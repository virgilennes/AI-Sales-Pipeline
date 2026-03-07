"""
Unit tests for deal API endpoints.

Tests the GET /api/deals and GET /api/deals/:id endpoints for correct behavior
with filtering, pagination, and RBAC enforcement.
"""
import pytest
from datetime import date, datetime, timedelta
from fastapi import status
from decimal import Decimal

from app.models.user import User
from app.models.deal import Deal
from app.models.activity import Activity
from app.services.auth_service import AuthService


@pytest.fixture
def sales_rep_user(db_session):
    """Create a sales rep user."""
    user = User(
        username="sales_rep",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="East",
        quota=100000
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def sales_manager_user(db_session):
    """Create a sales manager user."""
    user = User(
        username="sales_manager",
        password_hash=AuthService.hash_password("password"),
        role="sales_manager",
        region="East",
        quota=500000
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def admin_user(db_session):
    """Create an admin user."""
    user = User(
        username="admin",
        password_hash=AuthService.hash_password("password"),
        role="admin",
        region=None,
        quota=None
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def sample_deals(db_session, sales_rep_user):
    """Create sample deals for testing."""
    deals = []
    
    # Create deals in different stages
    stages = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed"]
    for i, stage in enumerate(stages):
        deal = Deal(
            deal_name=f"Deal {i+1}",
            value=Decimal(10000 * (i + 1)),
            owner_id=sales_rep_user.id,
            account_name=f"Account {i+1}",
            stage=stage,
            probability=20 * (i + 1),
            close_date=date.today() + timedelta(days=30 * (i + 1)),
            region="East",
            product_line="Product A",
            close_date_changes=0,
            engagement_score=50
        )
        db_session.add(deal)
        deals.append(deal)
    
    db_session.commit()
    
    # Refresh all deals
    for deal in deals:
        db_session.refresh(deal)
    
    return deals


@pytest.fixture
def stale_deal(db_session, sales_rep_user):
    """Create a stale deal (no activity in 14+ days)."""
    deal = Deal(
        deal_name="Stale Deal",
        value=Decimal(50000),
        owner_id=sales_rep_user.id,
        account_name="Stale Account",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Product B",
        close_date_changes=0,
        engagement_score=50
    )
    db_session.add(deal)
    db_session.commit()
    db_session.refresh(deal)
    
    # Add an old activity (20 days ago)
    activity = Activity(
        deal_id=deal.id,
        activity_type="call",
        activity_date=datetime.utcnow() - timedelta(days=20),
        notes="Old call"
    )
    db_session.add(activity)
    db_session.commit()
    
    return deal


class TestGetDealsEndpoint:
    """Tests for GET /api/deals endpoint."""
    
    def test_get_deals_requires_authentication(self, client, sample_deals):
        """Test that GET /api/deals requires authentication."""
        response = client.get("/api/deals")
        
        # Should return 401 without authentication
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
    
    def test_get_deals_returns_paginated_results(self, client, sales_rep_user, sample_deals):
        """Test that GET /api/deals returns paginated results."""
        # Login to get token
        login_response = client.post(
            "/api/auth/login",
            json={"username": "sales_rep", "password": "password"}
        )
        token = login_response.json()["token"]
        
        # Get deals
        response = client.get(
            "/api/deals",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        
        # Verify response structure
        assert "deals" in data
        assert "total" in data
        assert "page" in data
        assert "limit" in data
        assert "pages" in data
        
        # Verify deals are returned
        assert len(data["deals"]) == 5
        assert data["total"] == 5
        assert data["page"] == 1
        assert data["limit"] == 50
        
        # Cleanup
        AuthService.terminate_session(token)
    
    def test_get_deals_applies_rbac_for_sales_rep(self, db_session):
        """Test that sales rep only sees their own deals."""
        # Create users
        sales_rep = User(
            username="sales_rep",
            password_hash=AuthService.hash_password("password"),
            role="sales_rep",
            region="East",
            quota=100000
        )
        sales_manager = User(
            username="sales_manager",
            password_hash=AuthService.hash_password("password"),
            role="sales_manager",
            region="East",
            quota=500000
        )
        db_session.add_all([sales_rep, sales_manager])
        db_session.commit()
        db_session.refresh(sales_rep)
        db_session.refresh(sales_manager)
        
        # Create deals for different users
        deal1 = Deal(
            deal_name="Rep Deal",
            value=Decimal(10000),
            owner_id=sales_rep.id,
            account_name="Account 1",
            stage="Prospecting",
            probability=50,
            close_date=date.today() + timedelta(days=30),
            region="East",
            product_line="Product A"
        )
        deal2 = Deal(
            deal_name="Manager Deal",
            value=Decimal(20000),
            owner_id=sales_manager.id,
            account_name="Account 2",
            stage="Qualification",
            probability=60,
            close_date=date.today() + timedelta(days=30),
            region="East",
            product_line="Product A"
        )
        db_session.add_all([deal1, deal2])
        db_session.commit()
        
        # Create client with this session
        def override_get_db():
            try:
                yield db_session
            finally:
                pass
        
        from main import app
        from app.database import get_db
        app.dependency_overrides[get_db] = override_get_db
        
        from fastapi.testclient import TestClient
        with TestClient(app) as client:
            # Login as sales rep
            login_response = client.post(
                "/api/auth/login",
                json={"username": "sales_rep", "password": "password"}
            )
            token = login_response.json()["token"]
            
            # Get deals
            response = client.get(
                "/api/deals",
                headers={"Authorization": f"Bearer {token}"}
            )
            
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            
            # Sales rep should only see their own deal
            assert data["total"] == 1
            assert data["deals"][0]["dealName"] == "Rep Deal"
            
            # Cleanup
            AuthService.terminate_session(token)
        
        app.dependency_overrides.clear()
    
    def test_get_deals_with_region_filter(self, db_session):
        """Test filtering deals by region."""
        # Create user
        sales_rep = User(
            username="sales_rep",
            password_hash=AuthService.hash_password("password"),
            role="sales_rep",
            region="East",
            quota=100000
        )
        db_session.add(sales_rep)
        db_session.commit()
        db_session.refresh(sales_rep)
        
        # Create deals in different regions
        deal1 = Deal(
            deal_name="East Deal",
            value=Decimal(10000),
            owner_id=sales_rep.id,
            account_name="Account 1",
            stage="Prospecting",
            probability=50,
            close_date=date.today() + timedelta(days=30),
            region="East",
            product_line="Product A"
        )
        deal2 = Deal(
            deal_name="West Deal",
            value=Decimal(20000),
            owner_id=sales_rep.id,
            account_name="Account 2",
            stage="Qualification",
            probability=60,
            close_date=date.today() + timedelta(days=30),
            region="West",
            product_line="Product A"
        )
        db_session.add_all([deal1, deal2])
        db_session.commit()
        
        # Create client with this session
        def override_get_db():
            try:
                yield db_session
            finally:
                pass
        
        from main import app
        from app.database import get_db
        app.dependency_overrides[get_db] = override_get_db
        
        from fastapi.testclient import TestClient
        with TestClient(app) as client:
            # Login
            login_response = client.post(
                "/api/auth/login",
                json={"username": "sales_rep", "password": "password"}
            )
            token = login_response.json()["token"]
            
            # Get deals filtered by region
            response = client.get(
                "/api/deals?region=East",
                headers={"Authorization": f"Bearer {token}"}
            )
            
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            
            # Should only return East deals
            assert data["total"] == 1
            assert data["deals"][0]["region"] == "East"
            
            # Cleanup
            AuthService.terminate_session(token)
        
        app.dependency_overrides.clear()
    
    def test_get_deals_identifies_stale_deals(self, db_session):
        """Test that stale deals are correctly identified."""
        # Create user
        sales_rep = User(
            username="sales_rep",
            password_hash=AuthService.hash_password("password"),
            role="sales_rep",
            region="East",
            quota=100000
        )
        db_session.add(sales_rep)
        db_session.commit()
        db_session.refresh(sales_rep)
        
        # Create a stale deal (no activity in 14+ days)
        deal = Deal(
            deal_name="Stale Deal",
            value=Decimal(50000),
            owner_id=sales_rep.id,
            account_name="Stale Account",
            stage="Prospecting",
            probability=50,
            close_date=date.today() + timedelta(days=30),
            region="East",
            product_line="Product B",
            close_date_changes=0,
            engagement_score=50
        )
        db_session.add(deal)
        db_session.commit()
        db_session.refresh(deal)
        
        # Add an old activity (20 days ago)
        activity = Activity(
            deal_id=deal.id,
            activity_type="call",
            activity_date=datetime.utcnow() - timedelta(days=20),
            notes="Old call"
        )
        db_session.add(activity)
        db_session.commit()
        
        # Create client with this session
        def override_get_db():
            try:
                yield db_session
            finally:
                pass
        
        from main import app
        from app.database import get_db
        app.dependency_overrides[get_db] = override_get_db
        
        from fastapi.testclient import TestClient
        with TestClient(app) as client:
            # Login
            login_response = client.post(
                "/api/auth/login",
                json={"username": "sales_rep", "password": "password"}
            )
            token = login_response.json()["token"]
            
            # Get deals
            response = client.get(
                "/api/deals",
                headers={"Authorization": f"Bearer {token}"}
            )
            
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            
            # Verify stale flag is set
            assert len(data["deals"]) == 1
            deal_data = data["deals"][0]
            assert deal_data["isStale"] is True
            assert deal_data["isAtRisk"] is True
            assert "No activity in" in deal_data["riskFactors"][0]
            
            # Cleanup
            AuthService.terminate_session(token)
        
        app.dependency_overrides.clear()


class TestGetDealByIdEndpoint:
    """Tests for GET /api/deals/:id endpoint."""
    
    def test_get_deal_by_id_requires_authentication(self, client, sample_deals):
        """Test that GET /api/deals/:id requires authentication."""
        deal_id = sample_deals[0].id
        response = client.get(f"/api/deals/{deal_id}")
        
        # Should return 401 without authentication
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
    
    def test_get_deal_by_id_returns_deal_details(self, client, sales_rep_user, sample_deals):
        """Test that GET /api/deals/:id returns deal details."""
        # Login
        login_response = client.post(
            "/api/auth/login",
            json={"username": "sales_rep", "password": "password"}
        )
        token = login_response.json()["token"]
        
        # Get deal by ID
        deal_id = sample_deals[0].id
        response = client.get(
            f"/api/deals/{deal_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        
        # Verify deal details
        assert data["id"] == deal_id
        assert data["dealName"] == "Deal 1"
        assert data["value"] == 10000.0
        assert data["stage"] == "Prospecting"
        assert data["probability"] == 20
        
        # Cleanup
        AuthService.terminate_session(token)
    
    def test_get_deal_by_id_returns_404_for_nonexistent_deal(self, client, sales_rep_user):
        """Test that GET /api/deals/:id returns 404 for nonexistent deal."""
        # Login
        login_response = client.post(
            "/api/auth/login",
            json={"username": "sales_rep", "password": "password"}
        )
        token = login_response.json()["token"]
        
        # Try to get nonexistent deal
        response = client.get(
            "/api/deals/99999",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == status.HTTP_404_NOT_FOUND
        data = response.json()
        
        # Verify error structure
        assert "error" in data
        assert data["error"]["code"] == "DEAL_NOT_FOUND"
        
        # Cleanup
        AuthService.terminate_session(token)
    
    def test_get_deal_by_id_returns_404_for_unauthorized_deal(self, client, db_session, sales_rep_user, sales_manager_user):
        """Test that GET /api/deals/:id returns 404 for unauthorized deal."""
        # Create a deal owned by manager
        deal = Deal(
            deal_name="Manager Deal",
            value=Decimal(20000),
            owner_id=sales_manager_user.id,
            account_name="Account",
            stage="Qualification",
            probability=60,
            close_date=date.today() + timedelta(days=30),
            region="East",
            product_line="Product A"
        )
        db_session.add(deal)
        db_session.commit()
        db_session.refresh(deal)
        
        # Login as sales rep
        login_response = client.post(
            "/api/auth/login",
            json={"username": "sales_rep", "password": "password"}
        )
        token = login_response.json()["token"]
        
        # Try to get manager's deal
        response = client.get(
            f"/api/deals/{deal.id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Should return 404 (not authorized)
        assert response.status_code == status.HTTP_404_NOT_FOUND
        
        # Cleanup
        AuthService.terminate_session(token)
