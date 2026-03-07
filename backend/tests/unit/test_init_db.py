"""
Unit tests for database initialization script.

Tests verify that:
- Database tables are created correctly
- Seeding runs on first initialization
- Script is idempotent (safe to run multiple times)
- Execution completes within 5 seconds
"""
import pytest
import time
from pathlib import Path
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker

from app.init_db import initialize_database, is_database_empty
from app.database import Base
from app.models.user import User
from app.models.deal import Deal
from app.models.activity import Activity


@pytest.fixture
def temp_db_path(tmp_path):
    """Create a temporary database path for testing."""
    db_path = tmp_path / "test_pipeline.db"
    return db_path


@pytest.fixture
def temp_db_session(temp_db_path, monkeypatch):
    """Create a temporary database session for testing."""
    # Patch the DATABASE_PATH to use temp path
    import app.database
    monkeypatch.setattr(app.database, "DATABASE_PATH", temp_db_path)
    
    # Create engine and session for temp database
    engine = create_engine(f"sqlite:///{temp_db_path}")
    SessionLocal = sessionmaker(bind=engine)
    
    # Patch the engine and SessionLocal
    monkeypatch.setattr(app.database, "engine", engine)
    monkeypatch.setattr(app.database, "SessionLocal", SessionLocal)
    
    # Also patch in init_db module
    import app.init_db
    monkeypatch.setattr(app.init_db, "DATABASE_PATH", temp_db_path)
    monkeypatch.setattr(app.init_db, "SessionLocal", SessionLocal)
    
    yield SessionLocal
    
    # Cleanup
    engine.dispose()
    if temp_db_path.exists():
        temp_db_path.unlink()


def test_initialize_database_creates_tables(temp_db_session, temp_db_path):
    """Test that initialize_database creates all required tables."""
    # Ensure database doesn't exist yet
    assert not temp_db_path.exists()
    
    # Initialize database
    result = initialize_database()
    
    # Verify success
    assert result["success"] is True
    assert result["tables_created"] is True
    
    # Verify database file was created
    assert temp_db_path.exists()
    
    # Verify tables exist
    engine = create_engine(f"sqlite:///{temp_db_path}")
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    
    assert "users" in tables
    assert "deals" in tables
    assert "activities" in tables
    
    engine.dispose()


def test_initialize_database_seeds_on_first_run(temp_db_session, temp_db_path):
    """Test that initialize_database seeds data on first run."""
    # Initialize database
    result = initialize_database()
    
    # Verify seeding occurred
    assert result["seeded"] is True
    assert result["seed_result"] is not None
    
    # Verify seed results
    seed_result = result["seed_result"]
    assert seed_result["success"] is True
    assert seed_result["users_created"] >= 12  # 8 reps + 3 managers + 1 admin
    assert seed_result["deals_created"] >= 50
    assert seed_result["activities_created"] > 0
    
    # Verify data in database
    db = temp_db_session()
    try:
        user_count = db.query(User).count()
        deal_count = db.query(Deal).count()
        activity_count = db.query(Activity).count()
        
        assert user_count >= 12
        assert deal_count >= 50
        assert activity_count > 0
    finally:
        db.close()


def test_initialize_database_is_idempotent(temp_db_session, temp_db_path):
    """Test that initialize_database can be run multiple times safely."""
    # First initialization
    result1 = initialize_database()
    assert result1["success"] is True
    assert result1["seeded"] is True
    
    # Get initial counts
    db = temp_db_session()
    try:
        initial_user_count = db.query(User).count()
        initial_deal_count = db.query(Deal).count()
    finally:
        db.close()
    
    # Second initialization
    result2 = initialize_database()
    assert result2["success"] is True
    assert result2["seeded"] is False  # Should not seed again
    
    # Verify counts haven't changed
    db = temp_db_session()
    try:
        final_user_count = db.query(User).count()
        final_deal_count = db.query(Deal).count()
        
        assert final_user_count == initial_user_count
        assert final_deal_count == initial_deal_count
    finally:
        db.close()


def test_initialize_database_completes_within_5_seconds(temp_db_session, temp_db_path):
    """Test that initialize_database completes within 5 seconds (Requirement 11.6)."""
    start_time = time.time()
    result = initialize_database()
    end_time = time.time()
    
    execution_time = end_time - start_time
    
    # Verify success
    assert result["success"] is True
    
    # Verify execution time
    assert execution_time < 5.0, f"Initialization took {execution_time:.2f}s (requirement: < 5s)"
    assert result["execution_time_seconds"] < 5.0


def test_is_database_empty_returns_true_for_new_database(temp_db_session, temp_db_path):
    """Test that is_database_empty returns True for a new database."""
    # Database doesn't exist yet
    assert not temp_db_path.exists()
    
    # Should return True
    assert is_database_empty() is True


def test_is_database_empty_returns_false_after_seeding(temp_db_session, temp_db_path):
    """Test that is_database_empty returns False after seeding."""
    # Initialize and seed database
    initialize_database()
    
    # Should return False
    assert is_database_empty() is False


def test_initialize_database_creates_correct_user_distribution(temp_db_session, temp_db_path):
    """Test that seeding creates correct distribution of users across regions."""
    # Initialize database
    result = initialize_database()
    
    # Query users by role and region
    db = temp_db_session()
    try:
        sales_reps = db.query(User).filter(User.role == "sales_rep").all()
        managers = db.query(User).filter(User.role == "sales_manager").all()
        admins = db.query(User).filter(User.role == "admin").all()
        
        # Verify counts (Requirement 11.2)
        assert len(sales_reps) == 8
        assert len(managers) == 3
        assert len(admins) == 1
        
        # Verify regions
        regions = ["East", "West", "Central"]
        for region in regions:
            region_reps = [r for r in sales_reps if r.region == region]
            assert len(region_reps) > 0, f"No sales reps in {region} region"
            
            region_managers = [m for m in managers if m.region == region]
            assert len(region_managers) == 1, f"Expected 1 manager in {region} region"
    finally:
        db.close()


def test_initialize_database_creates_deals_in_all_stages(temp_db_session, temp_db_path):
    """Test that seeding creates deals in all 5 pipeline stages."""
    # Initialize database
    result = initialize_database()
    
    # Query deals by stage
    db = temp_db_session()
    try:
        stages = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed"]
        
        for stage in stages:
            stage_deals = db.query(Deal).filter(Deal.stage == stage).all()
            assert len(stage_deals) > 0, f"No deals in {stage} stage"
    finally:
        db.close()


def test_initialize_database_creates_activities_for_deals(temp_db_session, temp_db_path):
    """Test that seeding creates activity history for each deal."""
    # Initialize database
    result = initialize_database()
    
    # Query deals and verify they have activities
    db = temp_db_session()
    try:
        deals = db.query(Deal).all()
        
        for deal in deals:
            activities = db.query(Activity).filter(Activity.deal_id == deal.id).all()
            assert len(activities) > 0, f"Deal {deal.id} has no activities"
    finally:
        db.close()


def test_initialize_database_execution_time_is_recorded(temp_db_session, temp_db_path):
    """Test that execution time is recorded in the result."""
    result = initialize_database()
    
    assert "execution_time_seconds" in result
    assert isinstance(result["execution_time_seconds"], float)
    assert result["execution_time_seconds"] > 0
