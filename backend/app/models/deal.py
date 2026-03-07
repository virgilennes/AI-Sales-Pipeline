"""
Deal model for Sales Pipeline Dashboard.
"""
from datetime import datetime, date
from decimal import Decimal
from typing import List
from sqlalchemy import String, Numeric, Integer, Date, DateTime, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Deal(Base):
    """
    Deal model representing sales opportunities in the pipeline.
    
    Stages:
    - Prospecting: Initial contact and qualification
    - Qualification: Needs assessment and solution fit
    - Proposal: Formal proposal submitted
    - Negotiation: Terms and pricing discussion
    - Closed: Deal won or lost
    """
    __tablename__ = "deals"
    
    # Primary key
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    
    # Deal information
    deal_name: Mapped[str] = mapped_column(String(200), nullable=False)
    value: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    account_name: Mapped[str] = mapped_column(String(200), nullable=False)
    
    # Pipeline stage and probability
    stage: Mapped[str] = mapped_column(String(20), nullable=False)  # 'Prospecting', 'Qualification', 'Proposal', 'Negotiation', 'Closed'
    probability: Mapped[int] = mapped_column(Integer, nullable=False)  # 0-100
    
    # Dates
    close_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, 
        default=datetime.utcnow, 
        onupdate=datetime.utcnow, 
        nullable=False
    )
    
    # Categorization
    region: Mapped[str] = mapped_column(String(50), nullable=False)
    product_line: Mapped[str] = mapped_column(String(100), nullable=False)
    
    # Risk tracking
    close_date_changes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    engagement_score: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    
    # Foreign keys
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    
    # Relationships
    owner: Mapped["User"] = relationship(back_populates="deals")
    activities: Mapped[List["Activity"]] = relationship(
        back_populates="deal", 
        cascade="all, delete-orphan"
    )
    
    # Indexes for frequently queried fields
    __table_args__ = (
        Index('idx_deals_owner', 'owner_id'),
        Index('idx_deals_stage', 'stage'),
        Index('idx_deals_close_date', 'close_date'),
        Index('idx_deals_region', 'region'),
    )
    
    def __repr__(self) -> str:
        return f"<Deal(id={self.id}, name='{self.deal_name}', value={self.value}, stage='{self.stage}')>"
