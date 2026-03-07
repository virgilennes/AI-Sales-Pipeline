"""
Unit tests for deal service.
"""
import pytest
from datetime import datetime, timedelta, date
from decimal import Decimal

from app.models.user import User
from app.models.deal import Deal
from app.models.activity import Activity
from app.services.deal_service import get_deals, get_deal_by_id
from app.services.auth_service import AuthService


@pytest.fixture
def sales_rep(db_session):
    """Create a sales rep user."""
    user = User(
        username="rep1",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="East",
        quota=Decimal("100000")
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def sales_manager(db_session):
    """Create a sales manager user."""
    user = User(
        username="manager1",
        password_hash=AuthService.hash_password("password"),
        role="sales_manager",
        region="East",
        quota=None
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def admin_user(db_session):
    """Create an admin user."""
    user = User(
        username="admin1",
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
def sample_deal(db_session, sales_rep):
    """Create a sample deal."""
    deal = Deal(
        deal_name="Test Deal",
        value=Decimal("50000"),
        owner_id=sales_rep.id,
        account_name="Acme Corp",
        stage="Qualification",
        probability=60,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software",
        close_date_changes=0,
        engagement_score=50
    )
    db_session.add(deal)
    db_session.commit()
    db_session.refresh(deal)
    return deal


def test_get_deals_basic(db_session, sales_rep, sample_deal):
    """Test basic deal retrieval."""
    result = get_deals(db_session, sales_rep)
    
    assert result["total"] == 1
    assert result["page"] == 1
    assert result["limit"] == 50
    assert len(result["deals"]) == 1
    
    deal = result["deals"][0]
    assert deal["id"] == sample_deal.id
    assert deal["dealName"] == "Test Deal"
    assert deal["value"] == 50000.0
    assert deal["ownerName"] == "rep1"


def test_get_deals_with_pagination(db_session, sales_rep):
    """Test pagination logic."""
    # Create 75 deals
    for i in range(75):
        deal = Deal(
            deal_name=f"Deal {i}",
            value=Decimal("10000"),
            owner_id=sales_rep.id,
            account_name="Test Corp",
            stage="Prospecting",
            probability=50,
            close_date=date.today() + timedelta(days=30),
            region="East",
            product_line="Software"
        )
        db_session.add(deal)
    db_session.commit()
    
    # Test page 1 (default 50 items)
    result = get_deals(db_session, sales_rep, page=1, limit=50)
    assert result["total"] == 75
    assert result["pages"] == 2
    assert len(result["deals"]) == 50
    
    # Test page 2
    result = get_deals(db_session, sales_rep, page=2, limit=50)
    assert len(result["deals"]) == 25


def test_get_deals_filter_by_region(db_session, sales_rep):
    """Test filtering by region."""
    # Create deals in different regions
    deal1 = Deal(
        deal_name="East Deal",
        value=Decimal("10000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software"
    )
    deal2 = Deal(
        deal_name="West Deal",
        value=Decimal("20000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="West",
        product_line="Software"
    )
    db_session.add_all([deal1, deal2])
    db_session.commit()
    
    # Filter by East region
    result = get_deals(db_session, sales_rep, region="East")
    assert result["total"] == 1
    assert result["deals"][0]["region"] == "East"


def test_get_deals_filter_by_product_line(db_session, sales_rep):
    """Test filtering by product line."""
    # Create deals with different product lines
    deal1 = Deal(
        deal_name="Software Deal",
        value=Decimal("10000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software"
    )
    deal2 = Deal(
        deal_name="Hardware Deal",
        value=Decimal("20000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Hardware"
    )
    db_session.add_all([deal1, deal2])
    db_session.commit()
    
    # Filter by Software
    result = get_deals(db_session, sales_rep, product_line="Software")
    assert result["total"] == 1
    assert result["deals"][0]["productLine"] == "Software"


def test_get_deals_filter_by_date_range(db_session, sales_rep):
    """Test filtering by date range."""
    today = date.today()
    
    # Create deals with different close dates
    deal1 = Deal(
        deal_name="Near Deal",
        value=Decimal("10000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=today + timedelta(days=10),
        region="East",
        product_line="Software"
    )
    deal2 = Deal(
        deal_name="Far Deal",
        value=Decimal("20000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=today + timedelta(days=60),
        region="East",
        product_line="Software"
    )
    db_session.add_all([deal1, deal2])
    db_session.commit()
    
    # Filter by date range (next 30 days)
    result = get_deals(
        db_session, 
        sales_rep, 
        start_date=today,
        end_date=today + timedelta(days=30)
    )
    assert result["total"] == 1
    assert result["deals"][0]["dealName"] == "Near Deal"


def test_stale_deal_identification(db_session, sales_rep, sample_deal):
    """Test that deals with no activity in 14+ days are marked as stale."""
    # Deal with no activities should be stale
    result = get_deals(db_session, sales_rep)
    assert result["deals"][0]["isStale"] is True
    
    # Add recent activity
    activity = Activity(
        deal_id=sample_deal.id,
        activity_type="call",
        activity_date=datetime.utcnow() - timedelta(days=5),
        notes="Recent call"
    )
    db_session.add(activity)
    db_session.commit()
    
    # Deal should not be stale now
    result = get_deals(db_session, sales_rep)
    assert result["deals"][0]["isStale"] is False
    
    # Add old activity (15 days ago)
    activity.activity_date = datetime.utcnow() - timedelta(days=15)
    db_session.commit()
    
    # Deal should be stale again
    result = get_deals(db_session, sales_rep)
    assert result["deals"][0]["isStale"] is True


def test_at_risk_deal_identification(db_session, sales_rep, sample_deal):
    """Test at-risk deal identification based on multiple criteria."""
    # Initially not at risk
    result = get_deals(db_session, sales_rep)
    deal = result["deals"][0]
    
    # Should be at risk due to no activities
    assert deal["isAtRisk"] is True
    assert "No activities logged" in deal["riskFactors"]
    
    # Add recent activity to remove stale risk
    activity = Activity(
        deal_id=sample_deal.id,
        activity_type="call",
        activity_date=datetime.utcnow() - timedelta(days=5),
        notes="Recent call"
    )
    db_session.add(activity)
    db_session.commit()
    
    # Should not be at risk now
    result = get_deals(db_session, sales_rep)
    deal = result["deals"][0]
    assert deal["isAtRisk"] is False
    
    # Set close_date_changes to 2
    sample_deal.close_date_changes = 2
    db_session.commit()
    
    # Should be at risk due to close date changes
    result = get_deals(db_session, sales_rep)
    deal = result["deals"][0]
    assert deal["isAtRisk"] is True
    assert "Close date pushed back 2 times" in deal["riskFactors"]
    
    # Reset close_date_changes and set low engagement score
    sample_deal.close_date_changes = 0
    sample_deal.engagement_score = 30  # 40% decline from 50
    db_session.commit()
    
    # Should be at risk due to engagement decline
    result = get_deals(db_session, sales_rep)
    deal = result["deals"][0]
    assert deal["isAtRisk"] is True
    assert any("Engagement score declined" in factor for factor in deal["riskFactors"])


def test_get_deal_by_id(db_session, sales_rep, sample_deal):
    """Test retrieving a single deal by ID."""
    deal = get_deal_by_id(db_session, sample_deal.id, sales_rep)
    
    assert deal is not None
    assert deal["id"] == sample_deal.id
    assert deal["dealName"] == "Test Deal"
    assert deal["value"] == 50000.0


def test_get_deal_by_id_not_found(db_session, sales_rep):
    """Test retrieving a non-existent deal returns None."""
    deal = get_deal_by_id(db_session, 99999, sales_rep)
    assert deal is None


def test_rbac_sales_rep_access(db_session, sales_rep):
    """Test that sales rep can only see their own deals."""
    # Create another rep
    other_rep = User(
        username="rep2",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="East",
        quota=Decimal("100000")
    )
    db_session.add(other_rep)
    db_session.commit()
    
    # Create deals for both reps
    deal1 = Deal(
        deal_name="Rep1 Deal",
        value=Decimal("10000"),
        owner_id=sales_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software"
    )
    deal2 = Deal(
        deal_name="Rep2 Deal",
        value=Decimal("20000"),
        owner_id=other_rep.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software"
    )
    db_session.add_all([deal1, deal2])
    db_session.commit()
    
    # Sales rep should only see their own deal
    result = get_deals(db_session, sales_rep)
    assert result["total"] == 1
    assert result["deals"][0]["dealName"] == "Rep1 Deal"


def test_rbac_sales_manager_access(db_session, sales_manager):
    """Test that sales manager can see all deals in their region."""
    # Create reps in different regions
    rep_east = User(
        username="rep_east",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="East",
        quota=Decimal("100000")
    )
    rep_west = User(
        username="rep_west",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="West",
        quota=Decimal("100000")
    )
    db_session.add_all([rep_east, rep_west])
    db_session.commit()
    
    # Create deals in different regions
    deal_east = Deal(
        deal_name="East Deal",
        value=Decimal("10000"),
        owner_id=rep_east.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software"
    )
    deal_west = Deal(
        deal_name="West Deal",
        value=Decimal("20000"),
        owner_id=rep_west.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="West",
        product_line="Software"
    )
    db_session.add_all([deal_east, deal_west])
    db_session.commit()
    
    # Manager should only see deals in their region (East)
    result = get_deals(db_session, sales_manager)
    assert result["total"] == 1
    assert result["deals"][0]["region"] == "East"


def test_rbac_admin_access(db_session, admin_user):
    """Test that admin can see all deals."""
    # Create reps in different regions
    rep_east = User(
        username="rep_east",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="East",
        quota=Decimal("100000")
    )
    rep_west = User(
        username="rep_west",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="West",
        quota=Decimal("100000")
    )
    db_session.add_all([rep_east, rep_west])
    db_session.commit()
    
    # Create deals in different regions
    deal_east = Deal(
        deal_name="East Deal",
        value=Decimal("10000"),
        owner_id=rep_east.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="East",
        product_line="Software"
    )
    deal_west = Deal(
        deal_name="West Deal",
        value=Decimal("20000"),
        owner_id=rep_west.id,
        account_name="Test Corp",
        stage="Prospecting",
        probability=50,
        close_date=date.today() + timedelta(days=30),
        region="West",
        product_line="Software"
    )
    db_session.add_all([deal_east, deal_west])
    db_session.commit()
    
    # Admin should see all deals
    result = get_deals(db_session, admin_user)
    assert result["total"] == 2
