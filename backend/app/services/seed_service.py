"""
Seed service for Sales Pipeline Dashboard.
Generates realistic demo data for testing and demonstration.
"""
import random
from datetime import datetime, timedelta, date
from decimal import Decimal
from typing import List
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.deal import Deal
from app.models.activity import Activity
from app.services.auth_service import AuthService


# Configuration constants
REGIONS = ["East", "West", "Central"]
PRODUCT_LINES = ["Enterprise Software", "Cloud Services", "Consulting", "Hardware", "Training"]
STAGES = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed"]
ACTIVITY_TYPES = ["call", "email", "meeting"]

# Stage probability mapping (typical probabilities for each stage)
STAGE_PROBABILITIES = {
    "Prospecting": (10, 30),
    "Qualification": (25, 50),
    "Proposal": (40, 70),
    "Negotiation": (60, 90),
    "Closed": (90, 100)
}

# Sample names for generating users
FIRST_NAMES = ["John", "Sarah", "Michael", "Emily", "David", "Jessica", "Robert", "Amanda"]
LAST_NAMES = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis"]

# Sample account names
ACCOUNT_NAMES = [
    "Acme Corporation", "Global Tech Inc", "Innovate Solutions", "Enterprise Systems",
    "Digital Dynamics", "Future Industries", "Quantum Corp", "Nexus Partners",
    "Synergy Group", "Apex Technologies", "Vertex Solutions", "Pinnacle Enterprises",
    "Horizon Systems", "Catalyst Inc", "Momentum Corp", "Vanguard Group"
]


def _hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    return AuthService.hash_password(password)


def _create_users(db: Session) -> List[User]:
    """
    Create users: 8 sales reps (distributed across 3 regions),
    3 sales managers (1 per region), and 1 admin.
    """
    users = []
    
    # Create Dani Hill as top performer (East region)
    dani_hill = User(
        username="dani.hill",
        password_hash=_hash_password("password123"),
        role="sales_rep",
        region="East",
        quota=Decimal(1000000)
    )
    users.append(dani_hill)
    
    # Create KJ as sales rep (East region)
    kj = User(
        username="kj",
        password_hash=_hash_password("password123"),
        role="sales_rep",
        region="East",
        quota=Decimal(750000)
    )
    users.append(kj)
    
    # Create remaining 6 sales reps distributed across regions
    reps_per_region = {
        "East": 1,  # Already have Dani and KJ in East
        "West": 3,
        "Central": 2
    }
    
    rep_index = 0
    for region, count in reps_per_region.items():
        for i in range(count):
            first_name = FIRST_NAMES[rep_index % len(FIRST_NAMES)]
            last_name = LAST_NAMES[rep_index % len(LAST_NAMES)]
            username = f"{first_name.lower()}.{last_name.lower()}.{region.lower()}"
            
            user = User(
                username=username,
                password_hash=_hash_password("password123"),
                role="sales_rep",
                region=region,
                quota=Decimal(random.randint(500000, 1000000))
            )
            users.append(user)
            rep_index += 1
    
    # Create 1 sales manager per region
    for region in REGIONS:
        username = f"manager.{region.lower()}"
        user = User(
            username=username,
            password_hash=_hash_password("password123"),
            role="sales_manager",
            region=region,
            quota=None
        )
        users.append(user)
    
    # Create 1 admin user
    admin = User(
        username="admin",
        password_hash=_hash_password("admin123"),
        role="admin",
        region=None,
        quota=None
    )
    users.append(admin)
    
    # Add all users to database
    db.add_all(users)
    db.commit()
    
    # Refresh to get IDs
    for user in users:
        db.refresh(user)
    
    return users


def _create_deals(db: Session, sales_reps: List[User]) -> List[Deal]:
    """
    Create 50+ deals with random values between $10,000 and $500,000.
    Distribute deals across all 5 pipeline stages.
    Ensure some deals have close_date_changes >= 2 for at-risk testing.
    """
    deals = []
    num_deals = random.randint(50, 60)  # Generate 50-60 deals
    
    # Find Dani Hill and KJ
    dani_hill = next((u for u in sales_reps if u.username == "dani.hill"), None)
    kj = next((u for u in sales_reps if u.username == "kj"), None)
    
    # Ensure at least one deal per stage
    stage_counts = {stage: 0 for stage in STAGES}
    
    # Create Acme Corp at-risk deal for KJ first
    if kj:
        acme_deal = Deal(
            deal_name="Acme Corp - Enterprise Software",
            value=Decimal(350000),
            owner_id=kj.id,
            account_name="Acme Corporation",
            stage="Negotiation",
            probability=65,
            close_date=date.today() + timedelta(days=30),
            region=kj.region,
            product_line="Enterprise Software",
            close_date_changes=3,  # At-risk indicator
            engagement_score=55,
            created_at=datetime.utcnow() - timedelta(days=45)
        )
        deals.append(acme_deal)
        stage_counts["Negotiation"] += 1
    
    # Create high-value deals for Dani Hill (10 deals, mostly in later stages)
    if dani_hill:
        dani_stages = ["Proposal", "Negotiation", "Negotiation", "Closed", "Closed", 
                       "Closed", "Closed", "Closed", "Proposal", "Negotiation"]
        for idx, stage in enumerate(dani_stages):
            # High-value deals for Dani ($200k - $500k)
            value = Decimal(random.randint(200000, 500000))
            prob_min, prob_max = STAGE_PROBABILITIES[stage]
            probability = random.randint(prob_min, prob_max)
            
            deal = Deal(
                deal_name=f"{random.choice(ACCOUNT_NAMES)} - {random.choice(PRODUCT_LINES)}",
                value=value,
                owner_id=dani_hill.id,
                account_name=random.choice(ACCOUNT_NAMES),
                stage=stage,
                probability=probability,
                close_date=date.today() + timedelta(days=random.randint(1, 60)),
                region=dani_hill.region,
                product_line=random.choice(PRODUCT_LINES),
                close_date_changes=random.randint(0, 1),
                engagement_score=random.randint(70, 95),
                created_at=datetime.utcnow() - timedelta(days=random.randint(10, 60))
            )
            deals.append(deal)
            stage_counts[stage] += 1
    
    # Create remaining deals for other reps
    other_reps = [r for r in sales_reps if r.username not in ["dani.hill", "kj"]]
    remaining_deals = num_deals - len(deals)
    
    for i in range(remaining_deals):
        # Select owner (sales rep)
        owner = random.choice(other_reps) if other_reps else random.choice(sales_reps)
        
        # Select stage (ensure distribution)
        if i < len(STAGES) and stage_counts[STAGES[i]] == 0:
            # Ensure at least one deal per stage
            stage = STAGES[i]
        else:
            # Remaining deals: weighted distribution (more in early stages)
            stage = random.choices(
                STAGES,
                weights=[30, 25, 20, 15, 10],  # More deals in early stages
                k=1
            )[0]
        stage_counts[stage] += 1
        
        # Generate deal value between $10,000 and $500,000
        value = Decimal(random.randint(10000, 500000))
        
        # Generate probability based on stage
        prob_min, prob_max = STAGE_PROBABILITIES[stage]
        probability = random.randint(prob_min, prob_max)
        
        # Generate close date (within next 90 days for most deals)
        days_ahead = random.randint(1, 90)
        close_date = date.today() + timedelta(days=days_ahead)
        
        # Generate close_date_changes (ensure some deals have >= 2)
        if i % 10 == 0:  # Every 10th deal has high close_date_changes
            close_date_changes = random.randint(2, 5)
        else:
            close_date_changes = random.randint(0, 1)
        
        # Generate engagement score
        engagement_score = random.randint(30, 90)
        
        # Generate deal name
        deal_name = f"{random.choice(ACCOUNT_NAMES)} - {random.choice(PRODUCT_LINES)}"
        
        deal = Deal(
            deal_name=deal_name,
            value=value,
            owner_id=owner.id,
            account_name=random.choice(ACCOUNT_NAMES),
            stage=stage,
            probability=probability,
            close_date=close_date,
            region=owner.region,
            product_line=random.choice(PRODUCT_LINES),
            close_date_changes=close_date_changes,
            engagement_score=engagement_score,
            created_at=datetime.utcnow() - timedelta(days=random.randint(10, 60))
        )
        deals.append(deal)
    
    # Add all deals to database
    db.add_all(deals)
    db.commit()
    
    # Refresh to get IDs
    for deal in deals:
        db.refresh(deal)
    
    return deals


def _create_activities(db: Session, deals: List[Deal]) -> List[Activity]:
    """
    Generate activity history (calls, emails, meetings) for each deal.
    Ensure some deals are stale (no activity in 14+ days).
    """
    activities = []
    
    for i, deal in enumerate(deals):
        # Determine if this deal should be stale (every 8th deal)
        is_stale = (i % 8 == 0)
        
        if is_stale:
            # Stale deal: last activity 14-30 days ago
            num_activities = random.randint(1, 3)
            days_ago_range = (14, 30)
        else:
            # Active deal: recent activities
            num_activities = random.randint(2, 8)
            days_ago_range = (0, 13)
        
        # Generate activities for this deal
        for j in range(num_activities):
            activity_type = random.choice(ACTIVITY_TYPES)
            
            # Calculate activity date
            days_ago = random.randint(*days_ago_range)
            activity_date = datetime.utcnow() - timedelta(days=days_ago)
            
            # Generate notes
            notes_templates = {
                "call": [
                    "Discussed project requirements and timeline",
                    "Follow-up call to address technical questions",
                    "Pricing discussion with decision maker"
                ],
                "email": [
                    "Sent proposal document and pricing breakdown",
                    "Shared case studies and customer references",
                    "Follow-up on outstanding questions"
                ],
                "meeting": [
                    "Product demo with technical team",
                    "Executive briefing on solution benefits",
                    "Contract negotiation meeting"
                ]
            }
            notes = random.choice(notes_templates[activity_type])
            
            activity = Activity(
                deal_id=deal.id,
                activity_type=activity_type,
                activity_date=activity_date,
                notes=notes
            )
            activities.append(activity)
    
    # Add all activities to database
    db.add_all(activities)
    db.commit()
    
    return activities


def seed_database(db: Session) -> dict:
    """
    Seed the database with realistic demo data.
    
    Creates:
    - 8 sales rep users across 3 regions (East, West, Central)
    - 1 sales manager per region
    - 1 admin user
    - 50+ deals with random values between $10,000 and $500,000
    - Deals distributed across all 5 pipeline stages
    - Activity history for each deal
    - Some stale deals (no activity in 14+ days)
    - Some deals with close_date_changes >= 2 for at-risk testing
    
    This function is idempotent - it can be run multiple times safely.
    
    Args:
        db: Database session
        
    Returns:
        dict: Summary of seeded data with counts
    """
    start_time = datetime.utcnow()
    
    # Check if database is already seeded
    existing_users = db.query(User).count()
    if existing_users > 0:
        # Clear existing data for idempotency
        db.query(Activity).delete()
        db.query(Deal).delete()
        db.query(User).delete()
        db.commit()
    
    # Create users
    users = _create_users(db)
    sales_reps = [u for u in users if u.role == "sales_rep"]
    
    # Create deals
    deals = _create_deals(db, sales_reps)
    
    # Create activities
    activities = _create_activities(db, deals)
    
    # Calculate execution time
    end_time = datetime.utcnow()
    execution_time = (end_time - start_time).total_seconds()
    
    # Count stale deals (for verification)
    stale_count = 0
    at_risk_count = 0
    for deal in deals:
        # Check if stale
        if deal.activities:
            last_activity = max(a.activity_date for a in deal.activities)
            days_since_activity = (datetime.utcnow() - last_activity).days
            if days_since_activity >= 14:
                stale_count += 1
        
        # Check if at-risk
        if deal.close_date_changes >= 2:
            at_risk_count += 1
    
    return {
        "success": True,
        "users_created": len(users),
        "sales_reps_created": len(sales_reps),
        "deals_created": len(deals),
        "activities_created": len(activities),
        "stale_deals": stale_count,
        "at_risk_deals": at_risk_count,
        "execution_time_seconds": execution_time,
        "message": f"Database seeded successfully in {execution_time:.2f} seconds"
    }
