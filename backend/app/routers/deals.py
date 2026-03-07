"""
Deal API endpoints for Sales Pipeline Dashboard.

Provides endpoints for retrieving deals with filtering, pagination, and RBAC enforcement.
"""
from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.deal_service import get_deals, get_deal_by_id


router = APIRouter(prefix="/api/deals", tags=["deals"])


class DealsResponse(BaseModel):
    """Response model for GET /api/deals endpoint."""
    deals: list
    total: int
    page: int
    limit: int
    pages: int


class DealResponse(BaseModel):
    """Response model for GET /api/deals/:id endpoint."""
    id: int
    dealName: str
    value: float
    ownerId: int
    ownerName: str
    accountName: str
    stage: str
    probability: int
    closeDate: str
    region: str
    productLine: str
    createdAt: str
    updatedAt: str
    closeDateChanges: int
    engagementScore: int
    lastActivityDate: Optional[str]
    isStale: bool
    isAtRisk: bool
    riskFactors: Optional[list]


@router.get("", response_model=DealsResponse, status_code=status.HTTP_200_OK)
async def get_deals_endpoint(
    request: Request,
    db: Session = Depends(get_db),
    rep_id: Optional[int] = None,
    region: Optional[str] = None,
    product_line: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    limit: int = 50
):
    """
    Retrieve deals with filtering and pagination.
    
    Applies RBAC filters based on the authenticated user's role:
    - Sales Rep: Only sees their own deals
    - Sales Manager: Sees deals for their region
    - Admin: Sees all deals
    
    Query Parameters:
        rep_id: Filter by sales rep ID (optional)
        region: Filter by region (optional)
        product_line: Filter by product line (optional)
        start_date: Filter by close date >= start_date (optional, ISO format)
        end_date: Filter by close date <= end_date (optional, ISO format)
        page: Page number (1-indexed, default 1)
        limit: Items per page (default 50)
    
    Returns:
        DealsResponse with paginated deals and metadata
    
    Requirements:
        - 1.1: Display deals organized by pipeline stage
        - 1.2: Display deal details (value, owner, account, close date, probability)
        - 9.2: Response time within 300ms for up to 100 deals
        - 9.3: Pagination for deal lists
    """
    # Get user from request state (set by auth middleware)
    user = request.state.user
    
    # Call deal service to get filtered deals
    result = get_deals(
        db=db,
        user=user,
        rep_id=rep_id,
        region=region,
        product_line=product_line,
        start_date=start_date,
        end_date=end_date,
        page=page,
        limit=limit
    )
    
    return result


@router.get("/{deal_id}", response_model=DealResponse, status_code=status.HTTP_200_OK)
async def get_deal_by_id_endpoint(
    deal_id: int,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Retrieve a single deal by ID.
    
    Applies RBAC filters to ensure the user has permission to view the deal.
    
    Path Parameters:
        deal_id: The ID of the deal to retrieve
    
    Returns:
        DealResponse with deal details
    
    Raises:
        404 Not Found if deal doesn't exist or user is not authorized to view it
    
    Requirements:
        - 1.2: Display deal details
        - 7.5: Return error for unauthorized access
        - 9.2: Response time within 300ms
    """
    # Get user from request state (set by auth middleware)
    user = request.state.user
    
    # Call deal service to get deal by ID
    deal = get_deal_by_id(db=db, deal_id=deal_id, user=user)
    
    if deal is None:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={
                "error": {
                    "code": "DEAL_NOT_FOUND",
                    "message": f"Deal with ID {deal_id} not found or you don't have permission to view it"
                }
            }
        )
    
    return deal
