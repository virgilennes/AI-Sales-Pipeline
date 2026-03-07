"""
Unit tests for authentication API endpoints.

Tests the login and logout endpoints for correct behavior with valid
and invalid credentials.
"""
import pytest
from fastapi import status

from app.services.auth_service import AuthService


class TestLoginEndpoint:
    """Tests for POST /api/auth/login endpoint."""
    
    def test_login_with_valid_credentials(self, client, test_user):
        """Test that valid credentials create a session and return token."""
        response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "test_password"
            }
        )
        
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        
        # Verify response structure
        assert "token" in data
        assert "user" in data
        
        # Verify token is a valid UUID string
        assert isinstance(data["token"], str)
        assert len(data["token"]) == 36  # UUID format
        
        # Verify user data
        assert data["user"]["id"] == test_user.id
        assert data["user"]["username"] == "test_user"
        assert data["user"]["role"] == "sales_rep"
        assert data["user"]["region"] == "East"
    
    def test_login_with_invalid_username(self, client, test_user):
        """Test that invalid username returns 401 error."""
        response = client.post(
            "/api/auth/login",
            json={
                "username": "nonexistent_user",
                "password": "test_password"
            }
        )
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        data = response.json()
        
        # Verify error structure
        assert "error" in data
        assert data["error"]["code"] == "INVALID_CREDENTIALS"
        assert "Invalid username or password" in data["error"]["message"]
    
    def test_login_with_invalid_password(self, client, test_user):
        """Test that invalid password returns 401 error."""
        response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "wrong_password"
            }
        )
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        data = response.json()
        
        # Verify error structure
        assert "error" in data
        assert data["error"]["code"] == "INVALID_CREDENTIALS"
        assert "Invalid username or password" in data["error"]["message"]
    
    def test_login_with_missing_username(self, client):
        """Test that missing username returns validation error."""
        response = client.post(
            "/api/auth/login",
            json={
                "password": "test_password"
            }
        )
        
        # FastAPI returns 422 for validation errors
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    
    def test_login_with_missing_password(self, client):
        """Test that missing password returns validation error."""
        response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user"
            }
        )
        
        # FastAPI returns 422 for validation errors
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


class TestLogoutEndpoint:
    """Tests for POST /api/auth/logout endpoint."""
    
    def test_logout_with_valid_token(self, client, test_user):
        """Test that logout terminates the session."""
        # First, login to get a token
        login_response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "test_password"
            }
        )
        token = login_response.json()["token"]
        
        # Verify session exists
        assert token in AuthService._sessions
        
        # Logout
        logout_response = client.post(
            "/api/auth/logout",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert logout_response.status_code == status.HTTP_200_OK
        data = logout_response.json()
        
        # Verify response
        assert data["success"] is True
        
        # Verify session was terminated
        assert token not in AuthService._sessions
    
    def test_logout_without_token(self, client):
        """Test that logout without token still returns success."""
        response = client.post("/api/auth/logout")
        
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["success"] is True
    
    def test_logout_with_invalid_token(self, client):
        """Test that logout with invalid token returns success."""
        response = client.post(
            "/api/auth/logout",
            headers={"Authorization": "Bearer invalid_token"}
        )
        
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["success"] is True


class TestAuthenticationFlow:
    """Integration tests for complete authentication flow."""
    
    def test_login_and_logout_flow(self, client, test_user):
        """Test complete login and logout flow."""
        # Login
        login_response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "test_password"
            }
        )
        assert login_response.status_code == status.HTTP_200_OK
        token = login_response.json()["token"]
        
        # Verify session exists
        assert token in AuthService._sessions
        
        # Logout
        logout_response = client.post(
            "/api/auth/logout",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert logout_response.status_code == status.HTTP_200_OK
        
        # Verify session was terminated
        assert token not in AuthService._sessions
    
    def test_multiple_logins_create_separate_sessions(self, client, test_user):
        """Test that multiple logins create separate sessions."""
        # First login
        response1 = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "test_password"
            }
        )
        token1 = response1.json()["token"]
        
        # Second login
        response2 = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "test_password"
            }
        )
        token2 = response2.json()["token"]
        
        # Verify tokens are different
        assert token1 != token2
        
        # Verify both sessions exist
        assert token1 in AuthService._sessions
        assert token2 in AuthService._sessions
        
        # Cleanup
        AuthService.terminate_session(token1)
        AuthService.terminate_session(token2)
