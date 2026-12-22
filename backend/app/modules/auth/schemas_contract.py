"""
API Request/Response Data Contracts for the Authentication Module.

These TypedDict definitions specify the exact JSON payloads expected by the
SpendFlow mobile client (`mobile/src/modules/auth/api-contract.ts`).

TODO(manual-auth): Convert or pair these contracts with Pydantic v2 validation schemas
when implementing the real authentication endpoints.
"""

from typing import Literal, Optional, TypedDict


class RegisterRequestContract(TypedDict):
    full_name: str
    email: str
    password: str


class LoginRequestContract(TypedDict):
    email: str
    password: str


class RefreshTokenRequestContract(TypedDict):
    refresh_token: str


class UserProfileContract(TypedDict):
    id: str
    email: str
    full_name: str
    is_active: bool
    created_at: str  # ISO-8601 UTC timestamp


class AuthTokenPairContract(TypedDict):
    access_token: str
    refresh_token: str
    token_type: Literal["bearer"]
    expires_in_seconds: int
    user: UserProfileContract


class TokenPayloadContract(TypedDict):
    sub: str
    email: Optional[str]
    token_type: Literal["access", "refresh"]
    exp: int
    iat: int
    jti: Optional[str]
