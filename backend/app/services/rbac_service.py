"""
RBAC (Role-Based Access Control) service for Sales Pipeline Dashboard.

This service enforces role-based access control by applying filters to SQLAlchemy queries
based on user roles:
- Sales Rep: Can view only their own deals (owner_id = user.id)
- Sales Manager: Can view all deals in their region (owner.region = user.region)
- Admin: Can view all deals (no filtering)
"""
from sqlalchemy.orm import Query
from app.models.user import User
from app.models.deal import Deal


def apply_rbac_filters(query: Query, user: User) -> Query:
    """
    Apply role-based access control filters to a SQLAlchemy query.
    
    This function modifies the provided query to enforce RBAC rules based on the user's role:
    - Sales Rep: Filters deals where owner_id equals the user's id
    - Sales Manager: Filters deals where the owner's region equals the user's region
    - Admin: No filtering applied (can see all deals)
    
    Args:
        query: SQLAlchemy Query object for Deal model
        user: User object containing role and region information
    
    Returns:
        Modified Query object with appropriate RBAC filters applied
    
    Requirements:
        - 7.1: Sales Rep access control
        - 7.2: Sales Manager access control
        - 7.3: Admin access control
        - 7.4: Backend enforces access control rules
    """
    if user.role == "sales_rep":
        # Sales Rep: Filter by owner_id = user.id
        # Only show deals owned by this specific sales rep
        query = query.filter(Deal.owner_id == user.id)
    
    elif user.role == "sales_manager":
        # Sales Manager: Filter by owner.region = user.region
        # Show all deals where the owner's region matches the manager's region
        # Need to join with User table to access owner's region
        query = query.join(Deal.owner).filter(User.region == user.region)
    
    elif user.role == "admin":
        # Admin: No filtering
        # Admins can see all deals across all regions
        pass
    
    else:
        # Unknown role - apply most restrictive filter (no deals)
        # This is a safety measure for invalid roles
        query = query.filter(False)
    
    return query
