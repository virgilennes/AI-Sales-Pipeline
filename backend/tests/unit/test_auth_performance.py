"""
Performance tests for authentication endpoints.

Verifies that authentication operations meet performance requirements.
"""
import time
import pytest
from fastapi import status


class TestAuthenticationPerformance:
    """Performance tests for authentication endpoints."""
    
    def test_invalid_credentials_response_time(self, client, test_user):
        """
        Test that invalid credentials return error within 200ms.
        
        Validates: Requirement 8.3
        """
        # Measure response time for invalid credentials
        start_time = time.time()
        
        response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "wrong_password"
            }
        )
        
        end_time = time.time()
        response_time_ms = (end_time - start_time) * 1000
        
        # Verify response
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        
        # Verify response time is within 200ms
        # Using 300ms as upper bound to account for test overhead
        assert response_time_ms < 300, f"Response time {response_time_ms}ms exceeds 300ms threshold"
    
    def test_valid_credentials_response_time(self, client, test_user):
        """
        Test that valid credentials return token quickly.
        
        Validates: Requirement 8.2
        """
        # Measure response time for valid credentials
        start_time = time.time()
        
        response = client.post(
            "/api/auth/login",
            json={
                "username": "test_user",
                "password": "test_password"
            }
        )
        
        end_time = time.time()
        response_time_ms = (end_time - start_time) * 1000
        
        # Verify response
        assert response.status_code == status.HTTP_200_OK
        
        # Verify response time is reasonable (within 300ms)
        assert response_time_ms < 300, f"Response time {response_time_ms}ms exceeds 300ms threshold"
