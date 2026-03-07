"""
Authentication API endpoints for Sales Pipeline Dashboard.

Provides login and logout functionality with session-based authentication.
"""
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.auth_service import AuthService


router = APIRouter(prefix="/api/auth", tags=["authentication"])


class LoginRequest(BaseModel):
    """Request model for login endpoint."""
    username: str
    password: str


class LoginResponse(BaseModel):
    """Response model for successful login."""
    token: str
    user: dict


class LogoutResponse(BaseModel):
    """Response model for logout endpoint."""
    success: bool


@router.post("/login", response_model=LoginResponse, status_code=status.HTTP_200_OK)
async def login(request: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate user and create session.
    
    Validates credentials against the database and creates a session token
    if credentials are valid.
    
    Args:
        request: Login credentials (username and password)
        db: Database session
        
    Returns:
        LoginResponse with session token and user data
        
    Raises:
        401 Unauthorized if credentials are invalid
    """
    # Validate credentials
    user = AuthService.validate_credentials(db, request.username, request.password)
    
    if not user:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={
                "error": {
                    "code": "INVALID_CREDENTIALS",
                    "message": "Invalid username or password"
                }
            }
        )
    
    # Create session
    token = AuthService.create_session(user.id)
    
    # Return token and user data
    return {
        "token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role,
            "region": user.region
        }
    }


@router.post("/logout", response_model=LogoutResponse, status_code=status.HTTP_200_OK)
async def logout(request: Request):
    """
    Terminate user session.
    
    Extracts the session token from the Authorization header and terminates
    the session by removing it from the session store.
    
    Args:
        request: FastAPI request object with Authorization header
        
    Returns:
        LogoutResponse indicating success
    """
    # Extract token from Authorization header
    auth_header = request.headers.get("Authorization", "")
    token = None
    
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]  # Remove "Bearer " prefix
    
    # Terminate session
    if token:
        AuthService.terminate_session(token)
    
    return {"success": True}
