"""
Database initialization script for Sales Pipeline Dashboard.

This script:
1. Creates database tables if they don't exist
2. Seeds the database with demo data on first initialization
3. Ensures idempotent operation (safe to run multiple times)
4. Completes within 5 seconds

Usage:
    python -m app.init_db
"""
import sys
import time
from pathlib import Path

from app.database import init_db, SessionLocal, DATABASE_PATH
from app.services.seed_service import seed_database


def is_database_empty() -> bool:
    """
    Check if the database is empty (needs seeding).
    
    Returns:
        bool: True if database is empty or doesn't exist, False otherwise
    """
    # If database file doesn't exist, it's empty
    if not DATABASE_PATH.exists():
        return True
    
    # Check if there are any users in the database
    db = SessionLocal()
    try:
        from app.models.user import User
        user_count = db.query(User).count()
        return user_count == 0
    finally:
        db.close()


def initialize_database() -> dict:
    """
    Initialize the database by creating tables and seeding data.
    
    This function is idempotent and safe to run multiple times.
    On first run, it creates tables and seeds data.
    On subsequent runs, it only creates tables if they don't exist.
    
    Returns:
        dict: Initialization result with status and timing information
    """
    start_time = time.time()
    
    print("Starting database initialization...")
    
    # Step 1: Create database tables
    print("Creating database tables...")
    init_db()
    print("✓ Database tables created successfully")
    
    # Step 2: Check if database needs seeding
    needs_seeding = is_database_empty()
    
    seed_result = None
    if needs_seeding:
        print("Database is empty. Running seeding script...")
        db = SessionLocal()
        try:
            seed_result = seed_database(db)
            print(f"✓ Database seeded successfully")
            print(f"  - Users created: {seed_result['users_created']}")
            print(f"  - Deals created: {seed_result['deals_created']}")
            print(f"  - Activities created: {seed_result['activities_created']}")
            print(f"  - Stale deals: {seed_result['stale_deals']}")
            print(f"  - At-risk deals: {seed_result['at_risk_deals']}")
        except Exception as e:
            print(f"✗ Error seeding database: {e}", file=sys.stderr)
            raise
        finally:
            db.close()
    else:
        print("Database already contains data. Skipping seeding.")
    
    # Calculate total execution time
    end_time = time.time()
    execution_time = end_time - start_time
    
    print(f"\n✓ Database initialization completed in {execution_time:.2f} seconds")
    
    # Verify execution time requirement (< 5 seconds)
    if execution_time >= 5.0:
        print(f"⚠ Warning: Initialization took {execution_time:.2f}s (requirement: < 5s)", 
              file=sys.stderr)
    
    return {
        "success": True,
        "tables_created": True,
        "seeded": needs_seeding,
        "seed_result": seed_result,
        "execution_time_seconds": execution_time,
        "database_path": str(DATABASE_PATH.absolute())
    }


def main():
    """Main entry point for the initialization script."""
    try:
        result = initialize_database()
        
        if result["success"]:
            print("\n" + "="*60)
            print("DATABASE INITIALIZATION SUCCESSFUL")
            print("="*60)
            print(f"Database location: {result['database_path']}")
            print(f"Execution time: {result['execution_time_seconds']:.2f} seconds")
            
            if result["seeded"]:
                print("\nDemo data has been loaded. You can now:")
                print("  1. Start the API server: uvicorn main:app --reload")
                print("  2. Login with demo credentials:")
                print("     - Sales Rep: john.smith.east / password123")
                print("     - Manager: manager.east / password123")
                print("     - Admin: admin / admin123")
            
            sys.exit(0)
        else:
            print("\n✗ Database initialization failed", file=sys.stderr)
            sys.exit(1)
            
    except Exception as e:
        print(f"\n✗ Fatal error during initialization: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
