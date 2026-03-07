"""
User model for Sales Pipeline Dashboard.
"""
from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from sqlalchemy import String, Numeric, DateTime, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """
    User model representing sales reps, managers, and admins.
    
    Roles:
    - sales_rep: Can view only their own deals
    - sales_manager: Can view all deals in their region
    - admin: Can view all deals across all regions
    """
    __tablename__ = "users"
    
    # Primary key
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    
    # User credentials
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    
    # Role and permissions
    role: Mapped[str] = mapped_column(String(20), nullable=False)  # 'sales_rep', 'sales_manager', 'admin'
    region: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    
    # Sales quota (for sales reps)
    quota: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    
    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationships
    deals: Mapped[List["Deal"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    
    # Indexes
    __table_args__ = (
        Index('idx_users_username', 'username'),
    )
    
    def __repr__(self) -> str:
        return f"<User(id={self.id}, username='{self.username}', role='{self.role}')>"
