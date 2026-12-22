"""
Empty Interfaces & Service Contracts for the Authentication Module.

RESERVED FOR MANUAL IMPLEMENTATION:
Do NOT place business logic here. Implement concrete classes in dedicated files
(e.g., `security.py`, `repository.py`, `service.py`) following IMPLEMENTATION_GUIDE.md.
"""

from typing import Optional, Protocol

from app.modules.auth.schemas_contract import (
    AuthTokenPairContract,
    LoginRequestContract,
    RegisterRequestContract,
    TokenPayloadContract,
    UserProfileContract,
)


class IPasswordHasher(Protocol):
    """Contract for password hashing & verification using bcrypt."""

    def hash_password(self, plain_password: str) -> str: ...

    def verify_password(self, plain_password: str, password_hash: str) -> bool: ...


class ITokenService(Protocol):
    """Contract for issuing, verifying, and rotating JWT access & refresh tokens."""

    def create_access_token(self, subject: str, email: str) -> str: ...

    def create_refresh_token(self, subject: str) -> str: ...

    def decode_access_token(self, token: str) -> TokenPayloadContract: ...

    def decode_refresh_token(self, token: str) -> TokenPayloadContract: ...


class IUserRepository(Protocol):
    """Contract for User persistence backed by PostgreSQL + SQLAlchemy."""

    def get_by_id(self, user_id: str) -> Optional[UserProfileContract]: ...

    def get_by_email(self, email: str) -> Optional[UserProfileContract]: ...

    def create_user(
        self, email: str, full_name: str, password_hash: str
    ) -> UserProfileContract: ...


class IAuthService(Protocol):
    """Contract for high-level authentication workflows."""

    def register(self, payload: RegisterRequestContract) -> AuthTokenPairContract: ...

    def login(self, payload: LoginRequestContract) -> AuthTokenPairContract: ...

    def refresh_session(self, refresh_token: str) -> AuthTokenPairContract: ...

    def logout(self, refresh_token: str) -> None: ...

    def get_profile(self, user_id: str) -> UserProfileContract: ...
