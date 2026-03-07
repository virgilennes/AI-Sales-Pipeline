"""
Authentication service for Sales Pipeline Dashboard.

Provides session-based authentication with in-memory session storage.
Sessions use UUID tokens and passwords are hashed with bcrypt.
"""
import uuid
from datetime import datetime, timedelta
from typing import Optional, Dict
import bcrypt
from sqlalchemy.orm import Session

from app.models.user import User


class AuthService:
    """
    Authentication service managing user sessions and credentials.
    
    Features:
    - Password hashing with bcrypt
    - In-memory session store using UUID tokens
    - Session validation and expiration
    - Session termination
    """
    
    # In-memory session store: {token: {user_id, created_at, expires_at}}
    _sessions: Dict[str, Dict] = {}
    
    # Session expiration time (24 hours)
    SESSION_EXPIRATION_HOURS = 24
    
    @classmethod
    def validate_credentials(cls, db: Session, username: str, password: str) -> Optional[User]:
        """
        Validate user credentials against the database.
        
        Args:
            db: Database session
            username: Username to validate
            password: Plain text password to validate
            
        Returns:
            User object if credentials are valid, None otherwise
        """
        # Query user by username
        user = db.query(User).filter(User.username == username).first()
        
        if not user:
            return None
        
        # Verify password hash
        if not cls._verify_password(password, user.password_hash):
            return None
        
        return user
    
    @classmethod
    def create_session(cls, user_id: int) -> str:
        """
        Create a new session for the given user.
        
        Args:
            user_id: ID of the user to create session for
            
        Returns:
            UUID token string for the session
        """
        # Generate UUID token
        token = str(uuid.uuid4())
        
        # Calculate expiration time
        created_at = datetime.utcnow()
        expires_at = created_at + timedelta(hours=cls.SESSION_EXPIRATION_HOURS)
        
        # Store session in memory
        cls._sessions[token] = {
            "user_id": user_id,
            "created_at": created_at,
            "expires_at": expires_at
        }
        
        return token
    
    @classmethod
    def validate_session(cls, db: Session, token: str) -> Optional[User]:
        """
        Validate a session token and return the associated user.
        
        Args:
            db: Database session
            token: Session token to validate
            
        Returns:
            User object if session is valid, None otherwise
        """
        # Check if token exists in session store
        if token not in cls._sessions:
            return None
        
        session_data = cls._sessions[token]
        
        # Check if session has expired
        if datetime.utcnow() > session_data["expires_at"]:
            # Remove expired session
            del cls._sessions[token]
            return None
        
        # Retrieve user from database
        user = db.query(User).filter(User.id == session_data["user_id"]).first()
        
        return user
    
    @classmethod
    def terminate_session(cls, token: str) -> bool:
        """
        Terminate a session by removing it from the session store.
        
        Args:
            token: Session token to terminate
            
        Returns:
            True if session was terminated, False if token didn't exist
        """
        if token in cls._sessions:
            del cls._sessions[token]
            return True
        return False
    
    @staticmethod
    def hash_password(password: str) -> str:
        """
        Hash a plain text password using bcrypt.
        
        Args:
            password: Plain text password to hash
            
        Returns:
            Hashed password string
        """
        # Generate salt and hash password
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
        return hashed.decode('utf-8')
    
    @staticmethod
    def _verify_password(password: str, password_hash: str) -> bool:
        """
        Verify a plain text password against a bcrypt hash.
        
        Args:
            password: Plain text password to verify
            password_hash: Bcrypt hash to verify against
            
        Returns:
            True if password matches hash, False otherwise
        """
        return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))
