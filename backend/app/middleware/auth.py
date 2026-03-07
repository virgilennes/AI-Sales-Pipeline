"""
Authentication middleware for Sales Pipeline Dashboard.

This middleware validates session tokens on each request and attaches
the authenticated user to the request state for downstream handlers.
"""
from typing import Callable
from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.database import SessionLocal
from app.services.auth_service import AuthService


class AuthMiddleware(BaseHTTPMiddleware):
    """
    Middleware to validate session tokens and enforce authentication.
    
    For each request:
    1. Extracts session token from Authorization header
    2. Validates token using AuthService
    3. Attaches user object to request.state for downstream handlers
    4. Returns 401 for missing or invalid tokens
    
    Public endpoints (no authentication required):
    - /
    - /health
    - /api/auth/login
    - /docs
    - /openapi.json
    """
    
    # Endpoints that don't require authentication
    PUBLIC_PATHS = {
        "/",
        "/health",
        "/api/auth/login",
        "/api/auth/logout",
        "/docs",
        "/openapi.json",
        "/redoc",
    }
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process each request to validate authentication.
        
        Args:
            request: The incoming HTTP request
            call_next: The next middleware or route handler
            
        Returns:
            Response from the next handler, or 401 error response
        """
        # Skip authentication for public endpoints
        if request.url.path in self.PUBLIC_PATHS:
            return await call_next(request)
        
        # Extract Authorization header
        auth_header = request.headers.get("Authorization")
        
        if not auth_header:
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={
                    "error": {
                        "code": "MISSING_TOKEN",
                        "message": "Authorization header is required"
                    }
                }
            )
        
        # Extract token from "Bearer <token>" format
        token = self._extract_token(auth_header)
        
        if not token:
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={
                    "error": {
                        "code": "INVALID_TOKEN_FORMAT",
                        "message": "Authorization header must be in format: Bearer <token>"
                    }
                }
            )
        
        # Validate session token
        db = SessionLocal()
        try:
            user = AuthService.validate_session(db, token)
            
            if not user:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={
                        "error": {
                            "code": "INVALID_TOKEN",
                            "message": "Invalid or expired session token"
                        }
                    }
                )
            
            # Attach user to request state for downstream handlers
            request.state.user = user
            request.state.db = db
            
            # Continue to next handler
            response = await call_next(request)
            
            return response
            
        finally:
            db.close()
    
    @staticmethod
    def _extract_token(auth_header: str) -> str | None:
        """
        Extract token from Authorization header.
        
        Expected format: "Bearer <token>"
        
        Args:
            auth_header: The Authorization header value
            
        Returns:
            The token string, or None if format is invalid
        """
        parts = auth_header.split()
        
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return None
        
        return parts[1]
