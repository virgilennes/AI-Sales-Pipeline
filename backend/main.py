"""
Sales Pipeline Intelligence Dashboard - Main Application Entry Point

This module initializes the FastAPI application and configures the API routes.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.middleware.auth import AuthMiddleware
from app.routers import auth, deals
from app.init_db import initialize_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Initializes database on startup.
    """
    # Startup: Initialize database
    print("Initializing database on application startup...")
    try:
        result = initialize_database()
        if result["success"]:
            print(f"✓ Database ready (initialized in {result['execution_time_seconds']:.2f}s)")
        else:
            print("✗ Database initialization failed")
    except Exception as e:
        print(f"✗ Error during database initialization: {e}")
        raise
    
    yield
    
    # Shutdown: cleanup if needed
    print("Application shutting down...")


# Initialize FastAPI application
app = FastAPI(
    title="Sales Pipeline Intelligence Dashboard API",
    description="REST API for sales pipeline management and analytics",
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add authentication middleware
app.add_middleware(AuthMiddleware)

# Register routers
app.include_router(auth.router)
app.include_router(deals.router)


@app.get("/")
async def root():
    """Root endpoint - API health check"""
    return {
        "message": "Sales Pipeline Intelligence Dashboard API",
        "version": "0.1.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
