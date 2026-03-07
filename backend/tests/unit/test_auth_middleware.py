"""
Unit tests for authentication middleware.

Tests the AuthMiddleware class to ensure it correctly validates
session tokens and enforces authentication on protected routes.
"""
import pytest
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch

from app.middleware.auth import AuthMiddleware
from app.models.user import User


def create_test_app():
    """Create a test FastAPI application with auth middleware."""
    test_app = FastAPI()
    test_app.add_middleware(AuthMiddleware)
    
    @test_app.get("/")
    async def root():
        return {"message": "public"}
    
    @test_app.get("/api/auth/login")
    async def login():
        return {"message": "login"}
    
    @test_app.get("/api/protected")
    async def protected(request: Request):
        user = request.state.user
        return {"user_id": user.id, "username": user.username}
    
    return test_app


@pytest.fixture
def mock_user():
    """Create a mock user object."""
    user = Mock(spec=User)
    user.id = 1
    user.username = "test_user"
    user.role = "sales_rep"
    user.region = "East"
    return user


class TestAuthMiddleware:
    """Test suite for AuthMiddleware."""
    
    def test_public_endpoint_no_auth_required(self):
        """Test that public endpoints don't require authentication."""
        app = create_test_app()
        client = TestClient(app)
        response = client.get("/")
        assert response.status_code == 200
        assert response.json() == {"message": "public"}
    
    def test_login_endpoint_no_auth_required(self):
        """Test that login endpoint doesn't require authentication."""
        app = create_test_app()
        client = TestClient(app)
        response = client.get("/api/auth/login")
        assert response.status_code == 200
        assert response.json() == {"message": "login"}
    
    def test_protected_endpoint_missing_auth_header(self):
        """Test that protected endpoints return 401 when Authorization header is missing."""
        app = create_test_app()
        client = TestClient(app)
        response = client.get("/api/protected")
        assert response.status_code == 401
        assert response.json() == {
            "error": {
                "code": "MISSING_TOKEN",
                "message": "Authorization header is required"
            }
        }
    
    def test_protected_endpoint_invalid_auth_format(self):
        """Test that invalid Authorization header format returns 401."""
        app = create_test_app()
        client = TestClient(app)
        response = client.get(
            "/api/protected",
            headers={"Authorization": "InvalidFormat token123"}
        )
        assert response.status_code == 401
        assert response.json() == {
            "error": {
                "code": "INVALID_TOKEN_FORMAT",
                "message": "Authorization header must be in format: Bearer <token>"
            }
        }
    
    def test_protected_endpoint_missing_bearer_prefix(self):
        """Test that Authorization header without Bearer prefix returns 401."""
        app = create_test_app()
        client = TestClient(app)
        response = client.get(
            "/api/protected",
            headers={"Authorization": "token123"}
        )
        assert response.status_code == 401
        assert response.json() == {
            "error": {
                "code": "INVALID_TOKEN_FORMAT",
                "message": "Authorization header must be in format: Bearer <token>"
            }
        }
    
    @patch('app.middleware.auth.AuthService.validate_session')
    @patch('app.middleware.auth.SessionLocal')
    def test_protected_endpoint_invalid_token(self, mock_session_local, mock_validate):
        """Test that invalid session token returns 401."""
        # Mock database session
        mock_db = Mock()
        mock_session_local.return_value = mock_db
        
        # Mock validate_session to return None (invalid token)
        mock_validate.return_value = None
        
        app = create_test_app()
        client = TestClient(app)
        response = client.get(
            "/api/protected",
            headers={"Authorization": "Bearer invalid_token"}
        )
        
        assert response.status_code == 401
        assert response.json() == {
            "error": {
                "code": "INVALID_TOKEN",
                "message": "Invalid or expired session token"
            }
        }
        
        # Verify validate_session was called with correct arguments
        mock_validate.assert_called_once_with(mock_db, "invalid_token")
        mock_db.close.assert_called_once()
    
    @patch('app.middleware.auth.AuthService.validate_session')
    @patch('app.middleware.auth.SessionLocal')
    def test_protected_endpoint_valid_token(self, mock_session_local, mock_validate, mock_user):
        """Test that valid session token allows access and attaches user to request."""
        # Mock database session
        mock_db = Mock()
        mock_session_local.return_value = mock_db
        
        # Mock validate_session to return a valid user
        mock_validate.return_value = mock_user
        
        app = create_test_app()
        client = TestClient(app)
        response = client.get(
            "/api/protected",
            headers={"Authorization": "Bearer valid_token"}
        )
        
        assert response.status_code == 200
        assert response.json() == {
            "user_id": 1,
            "username": "test_user"
        }
        
        # Verify validate_session was called with correct arguments
        mock_validate.assert_called_once_with(mock_db, "valid_token")
        mock_db.close.assert_called_once()
    
    @patch('app.middleware.auth.AuthService.validate_session')
    @patch('app.middleware.auth.SessionLocal')
    def test_protected_endpoint_case_insensitive_bearer(self, mock_session_local, mock_validate, mock_user):
        """Test that Bearer prefix is case-insensitive."""
        # Mock database session
        mock_db = Mock()
        mock_session_local.return_value = mock_db
        
        # Mock validate_session to return a valid user
        mock_validate.return_value = mock_user
        
        app = create_test_app()
        client = TestClient(app)
        
        # Test with lowercase "bearer"
        response = client.get(
            "/api/protected",
            headers={"Authorization": "bearer valid_token"}
        )
        
        assert response.status_code == 200
        assert response.json() == {
            "user_id": 1,
            "username": "test_user"
        }
    
    def test_extract_token_valid_format(self):
        """Test token extraction from valid Authorization header."""
        middleware = AuthMiddleware(app=Mock())
        
        token = middleware._extract_token("Bearer abc123")
        assert token == "abc123"
    
    def test_extract_token_invalid_format(self):
        """Test token extraction returns None for invalid format."""
        middleware = AuthMiddleware(app=Mock())
        
        # Missing Bearer prefix
        assert middleware._extract_token("abc123") is None
        
        # Wrong prefix
        assert middleware._extract_token("Basic abc123") is None
        
        # Too many parts
        assert middleware._extract_token("Bearer abc 123") is None
        
        # Empty string
        assert middleware._extract_token("") is None
    
    def test_extract_token_case_insensitive(self):
        """Test that Bearer prefix is case-insensitive."""
        middleware = AuthMiddleware(app=Mock())
        
        assert middleware._extract_token("bearer abc123") == "abc123"
        assert middleware._extract_token("BEARER abc123") == "abc123"
        assert middleware._extract_token("BeArEr abc123") == "abc123"


class TestPublicPaths:
    """Test suite for public path configuration."""
    
    @pytest.mark.parametrize("path", [
        "/",
        "/health",
        "/api/auth/login",
        "/docs",
        "/openapi.json",
        "/redoc",
    ])
    def test_public_paths_no_auth_required(self, path):
        """Test that all configured public paths don't require authentication."""
        test_app = FastAPI()
        test_app.add_middleware(AuthMiddleware)
        
        @test_app.get(path)
        async def endpoint():
            return {"message": "ok"}
        
        client = TestClient(test_app)
        response = client.get(path)
        
        # Should not return 401 (may return 200 or 404 depending on route)
        assert response.status_code != 401
