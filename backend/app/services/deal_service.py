"""
Deal service for Sales Pipeline Dashboard.

This service provides business logic for retrieving and filtering deals with:
- RBAC enforcement
- Stale deal detection (no activity in 14+ days)
- At-risk deal identification
- Pagination support
"""
from datetime import datetime, timedelta, date
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, and_, or_

from app.models.deal import Deal
from app.models.activity import Activity
from app.models.user import User
from app.services.rbac_service import apply_rbac_filters


def get_deals(
    db: Session,
    user: User,
    rep_id: Optional[int] = None,
    region: Optional[str] = None,
    product_line: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    limit: int = 50
) -> Dict[str, Any]:
    """
    Retrieve deals with filtering, pagination, and RBAC enforcement.
    
    This function:
    1. Applies RBAC filters based on user role
    2. Applies optional filters (rep_id, region, product_line, date_range)
    3. Calculates isStale flag (no activity in 14+ days)
    4. Calculates isAtRisk flag and riskFactors list
    5. Returns paginated results
    
    Args:
        db: Database session
        user: Current user (for RBAC)
        rep_id: Filter by sales rep ID (optional)
        region: Filter by region (optional)
        product_line: Filter by product line (optional)
        start_date: Filter by close date >= start_date (optional)
        end_date: Filter by close date <= end_date (optional)
        page: Page number (1-indexed, default 1)
        limit: Items per page (default 50)
    
    Returns:
        Dictionary with:
        - deals: List of deal dictionaries with calculated fields
        - total: Total number of deals matching filters
        - page: Current page number
        - limit: Items per page
        - pages: Total number of pages
    
    Requirements:
        - 1.3, 1.4, 1.5, 1.6, 1.7: Filtering by rep, region, product line, date range
        - 3.1: Stale deal identification
        - 5.1, 5.2: At-risk deal identification and risk factors
        - 7.1, 7.2, 7.3: RBAC enforcement
        - 9.3: Pagination
    """
    # Start with base query
    query = db.query(Deal)
    
    # Apply RBAC filters based on user role
    query = apply_rbac_filters(query, user)
    
    # Apply optional filters
    if rep_id is not None:
        query = query.filter(Deal.owner_id == rep_id)
    
    if region is not None:
        query = query.filter(Deal.region == region)
    
    if product_line is not None:
        query = query.filter(Deal.product_line == product_line)
    
    if start_date is not None:
        query = query.filter(Deal.close_date >= start_date)
    
    if end_date is not None:
        query = query.filter(Deal.close_date <= end_date)
    
    # Get total count before pagination
    total = query.count()
    
    # Calculate total pages
    pages = (total + limit - 1) // limit if total > 0 else 1
    
    # Apply pagination
    offset = (page - 1) * limit
    query = query.offset(offset).limit(limit)
    
    # Eager load relationships to avoid N+1 queries
    query = query.options(
        joinedload(Deal.owner),
        joinedload(Deal.activities)
    )
    
    # Execute query
    deals = query.all()
    
    # Calculate derived fields for each deal
    deal_list = []
    for deal in deals:
        deal_dict = _format_deal_with_flags(deal)
        deal_list.append(deal_dict)
    
    return {
        "deals": deal_list,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages
    }


def get_deal_by_id(db: Session, deal_id: int, user: User) -> Optional[Dict[str, Any]]:
    """
    Retrieve a single deal by ID with RBAC enforcement.
    
    Args:
        db: Database session
        deal_id: Deal ID to retrieve
        user: Current user (for RBAC)
    
    Returns:
        Deal dictionary with calculated fields, or None if not found or unauthorized
    
    Requirements:
        - 7.1, 7.2, 7.3: RBAC enforcement
        - 7.5: Return error for unauthorized access
    """
    # Start with base query
    query = db.query(Deal).filter(Deal.id == deal_id)
    
    # Apply RBAC filters
    query = apply_rbac_filters(query, user)
    
    # Eager load relationships
    query = query.options(
        joinedload(Deal.owner),
        joinedload(Deal.activities)
    )
    
    # Execute query
    deal = query.first()
    
    if deal is None:
        return None
    
    # Format deal with calculated fields
    return _format_deal_with_flags(deal)


def _format_deal_with_flags(deal: Deal) -> Dict[str, Any]:
    """
    Format a Deal object as a dictionary with calculated flags.
    
    Calculates:
    - isStale: True if no activity in 14+ days
    - isAtRisk: True if any risk condition is met
    - riskFactors: List of specific risk factors
    - lastActivityDate: Date of most recent activity
    
    Args:
        deal: Deal model instance with loaded activities relationship
    
    Returns:
        Dictionary with all deal fields plus calculated flags
    
    Requirements:
        - 3.1: Stale deal identification (no activity in 14+ days)
        - 5.1: At-risk deal identification
        - 5.2: Risk factors list
    """
    # Calculate last activity date
    last_activity_date = None
    if deal.activities:
        last_activity_date = max(activity.activity_date for activity in deal.activities)
    
    # Calculate isStale flag (no activity in 14+ days)
    is_stale = False
    if last_activity_date is None:
        # No activities at all - consider stale
        is_stale = True
    else:
        days_since_activity = (datetime.utcnow() - last_activity_date).days
        is_stale = days_since_activity >= 14
    
    # Calculate isAtRisk flag and risk factors
    risk_factors = []
    
    # Risk factor 1: No activity in 14+ days
    if is_stale:
        if last_activity_date is None:
            risk_factors.append("No activities logged")
        else:
            days_since = (datetime.utcnow() - last_activity_date).days
            risk_factors.append(f"No activity in {days_since} days")
    
    # Risk factor 2: Close date pushed back 2+ times
    if deal.close_date_changes >= 2:
        risk_factors.append(f"Close date pushed back {deal.close_date_changes} times")
    
    # Risk factor 3: Engagement score declined by 20% or more
    # Assuming initial engagement score is 50 (default value)
    initial_engagement_score = 50
    engagement_decline = initial_engagement_score - deal.engagement_score
    engagement_decline_percent = (engagement_decline / initial_engagement_score) * 100
    
    if engagement_decline_percent >= 20:
        risk_factors.append(f"Engagement score declined by {int(engagement_decline_percent)}%")
    
    is_at_risk = len(risk_factors) > 0
    
    # Format deal as dictionary
    deal_dict = {
        "id": deal.id,
        "dealName": deal.deal_name,
        "value": float(deal.value),
        "ownerId": deal.owner_id,
        "ownerName": deal.owner.username,
        "accountName": deal.account_name,
        "stage": deal.stage,
        "probability": deal.probability,
        "closeDate": deal.close_date.isoformat(),
        "region": deal.region,
        "productLine": deal.product_line,
        "createdAt": deal.created_at.isoformat(),
        "updatedAt": deal.updated_at.isoformat(),
        "closeDateChanges": deal.close_date_changes,
        "engagementScore": deal.engagement_score,
        "lastActivityDate": last_activity_date.isoformat() if last_activity_date else None,
        "isStale": is_stale,
        "isAtRisk": is_at_risk,
        "riskFactors": risk_factors if is_at_risk else None
    }
    
    return deal_dict
