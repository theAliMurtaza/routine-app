"""
Authentication Adapter providing `get_current_user` FastAPI dependency.

Verifies Bearer JWT access tokens against the `User` database model by default
(`AUTH_MOCK_MODE=false`), and still supports `AUTH_MOCK_MODE=true` for local mock runs.
"""

from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import UnauthorizedError
from app.modules.auth.repository import UserRepository
from app.modules.auth.security import JwtTokenService


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str
    full_name: str
    is_mock: bool = False


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    x_mock_user_id: Optional[str] = Header(default=None, alias="X-Mock-User-Id"),
    db: Session = Depends(get_db),
) -> CurrentUser:
    """Resolve the currently authenticated user from a Bearer JWT access token."""
    settings = get_settings()

    if settings.auth_mock_mode:
        return CurrentUser(
            id=x_mock_user_id or settings.mock_user_id,
            email=settings.mock_user_email,
            full_name=settings.mock_user_name,
            is_mock=True,
        )

    if not authorization or not authorization.startswith("Bearer "):
        raise UnauthorizedError("Missing or malformed Authorization header.")

    raw_token = authorization.split(" ", 1)[1].strip()
    if not raw_token:
        raise UnauthorizedError("Missing Bearer token.")

    claims = JwtTokenService().decode_access_token(raw_token)
    user = UserRepository(db).get_by_id(claims.sub)
    if not user or not user.is_active:
        raise UnauthorizedError("User account not found or inactive.")

    return CurrentUser(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_mock=False,
    )
