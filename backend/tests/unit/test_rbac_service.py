"""
Unit tests for RBAC service.
"""
import pytest
from decimal import Decimal
from datetime import date
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.deal import Deal
from app.services.rbac_service import apply_rbac_filters
from app.services.auth_service import AuthService


@pytest.fixture
def sales_rep_user(db_session):
    """Create a sales rep user."""
    user = User(
        username="sales_rep",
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
def sales_manager_user(db_session):
    """Create a sales manager user."""
    user = User(
        username="sales_manager",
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
    # Create another user in a different region
    other_user_east = User(
        username="other_rep_east",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="East",
        quota=Decimal("100000")
    )
    other_user_west = User(
        username="other_rep_west",
        password_hash=AuthService.hash_password("password"),
        role="sales_rep",
        region="West",
        quota=Decimal("100000")
    )
    db_session.add(other_user_east)
    db_session.add(other_user_west)
    db_session.commit()
    db_session.refresh(other_user_east)
    db_session.refresh(other_user_west)
    
    # Create deals for different users
    deals = [
        Deal(
            deal_name="Deal 1 - Sales Rep",
            value=Decimal("50000"),
            owner_id=sales_rep_user.id,
            account_name="Account 1",
            stage="Prospecting",
            probability=50,
            close_date=date(2024, 12, 31),
            region="East",
            product_line="Product A"
        ),
        Deal(
            deal_name="Deal 2 - Other East Rep",
            value=Decimal("75000"),
            owner_id=other_user_east.id,
            account_name="Account 2",
            stage="Qualification",
            probability=60,
            close_date=date(2024, 12, 31),
            region="East",
            product_line="Product B"
        ),
        Deal(
            deal_name="Deal 3 - West Rep",
            value=Decimal("100000"),
            owner_id=other_user_west.id,
            account_name="Account 3",
            stage="Proposal",
            probability=70,
            close_date=date(2024, 12, 31),
            region="West",
            product_line="Product C"
        ),
    ]
    
    for deal in deals:
        db_session.add(deal)
    db_session.commit()
    
    return deals


def test_sales_rep_sees_only_own_deals(db_session, sales_rep_user, sample_deals):
    """Test that sales rep can only see their own deals."""
    query = db_session.query(Deal)
    filtered_query = apply_rbac_filters(query, sales_rep_user)
    results = filtered_query.all()
    
    # Sales rep should only see 1 deal (their own)
    assert len(results) == 1
    assert results[0].owner_id == sales_rep_user.id
    assert results[0].deal_name == "Deal 1 - Sales Rep"


def test_sales_manager_sees_region_deals(db_session, sales_manager_user, sample_deals):
    """Test that sales manager can see all deals in their region."""
    query = db_session.query(Deal)
    filtered_query = apply_rbac_filters(query, sales_manager_user)
    results = filtered_query.all()
    
    # Sales manager should see 2 deals (both in East region)
    assert len(results) == 2
    assert all(deal.region == "East" for deal in results)
    deal_names = [deal.deal_name for deal in results]
    assert "Deal 1 - Sales Rep" in deal_names
    assert "Deal 2 - Other East Rep" in deal_names


def test_admin_sees_all_deals(db_session, admin_user, sample_deals):
    """Test that admin can see all deals across all regions."""
    query = db_session.query(Deal)
    filtered_query = apply_rbac_filters(query, admin_user)
    results = filtered_query.all()
    
    # Admin should see all 3 deals
    assert len(results) == 3
    deal_names = [deal.deal_name for deal in results]
    assert "Deal 1 - Sales Rep" in deal_names
    assert "Deal 2 - Other East Rep" in deal_names
    assert "Deal 3 - West Rep" in deal_names


def test_unknown_role_sees_no_deals(db_session, sample_deals):
    """Test that unknown role sees no deals (safety measure)."""
    # Create user with invalid role
    invalid_user = User(
        username="invalid_role",
        password_hash=AuthService.hash_password("password"),
        role="invalid_role",
        region="East",
        quota=None
    )
    db_session.add(invalid_user)
    db_session.commit()
    
    query = db_session.query(Deal)
    filtered_query = apply_rbac_filters(query, invalid_user)
    results = filtered_query.all()
    
    # Invalid role should see no deals
    assert len(results) == 0


def test_rbac_filters_preserve_other_filters(db_session, sales_manager_user, sample_deals):
    """Test that RBAC filters work with other query filters."""
    # Apply RBAC filter and additional stage filter
    query = db_session.query(Deal).filter(Deal.stage == "Qualification")
    filtered_query = apply_rbac_filters(query, sales_manager_user)
    results = filtered_query.all()
    
    # Should only see the Qualification deal in East region
    assert len(results) == 1
    assert results[0].deal_name == "Deal 2 - Other East Rep"
    assert results[0].stage == "Qualification"
