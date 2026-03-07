"""
Middleware package for Sales Pipeline Dashboard.
"""
from .auth import AuthMiddleware

__all__ = ["AuthMiddleware"]
