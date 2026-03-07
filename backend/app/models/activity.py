"""
Activity model for Sales Pipeline Dashboard.
"""
from datetime import datetime
from typing import Optional
from sqlalchemy import String, DateTime, ForeignKey, Index, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Activity(Base):
    """
    Activity model representing interactions with deals.
    
    Activity types:
    - call: Phone call with prospect/customer
    - email: Email communication
    - meeting: In-person or virtual meeting
    """
    __tablename__ = "activities"
    
    # Primary key
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    
    # Activity information
    activity_type: Mapped[str] = mapped_column(String(20), nullable=False)  # 'call', 'email', 'meeting'
    activity_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Foreign keys with cascade delete
    deal_id: Mapped[int] = mapped_column(ForeignKey("deals.id", ondelete="CASCADE"), nullable=False)
    
    # Relationships
    deal: Mapped["Deal"] = relationship(back_populates="activities")
    
    # Indexes for frequently queried fields
    __table_args__ = (
        Index('idx_activities_deal', 'deal_id'),
        Index('idx_activities_date', 'activity_date'),
    )
    
    def __repr__(self) -> str:
        return f"<Activity(id={self.id}, type='{self.activity_type}', deal_id={self.deal_id}, date={self.activity_date})>"
