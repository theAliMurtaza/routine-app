from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.modules.auth.models import User
from app.modules.auth.repository import UserRepository
from app.modules.auth.schemas import (
    AuthTokenPairResponse,
    LoginRequest,
    RegisterRequest,
    UserProfileResponse,
)
from app.modules.auth.security import BcryptPasswordHasher, JwtTokenService


class AuthService:
    """High-level authentication workflows with refresh token rotation."""

    def __init__(
        self,
        db: Session,
        password_hasher: BcryptPasswordHasher | None = None,
        token_service: JwtTokenService | None = None,
    ) -> None:
        self.repo = UserRepository(db)
        self.hasher = password_hasher or BcryptPasswordHasher()
        self.tokens = token_service or JwtTokenService()

    def _issue_token_pair(self, user: User) -> AuthTokenPairResponse:
        access_token = self.tokens.create_access_token(
            subject=user.id, email=user.email
        )
        refresh_token, jti, expires_at = self.tokens.create_refresh_token(
            subject=user.id
        )
        self.repo.store_refresh_token(
            user_id=user.id,
            jti=jti,
            token_hash=self.tokens.hash_token(refresh_token),
            expires_at=expires_at,
        )
        return AuthTokenPairResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in_seconds=self.tokens.access_expires_in_seconds,
            user=UserProfileResponse.model_validate(user),
        )

    def register(self, payload: RegisterRequest) -> AuthTokenPairResponse:
        existing = self.repo.get_by_email(payload.email)
        if existing:
            raise ConflictError(
                "An account with this email address already exists.",
                details={"email": payload.email},
            )

        password_hash = self.hasher.hash_password(payload.password)
        user = self.repo.create_user(
            email=payload.email,
            full_name=payload.full_name,
            password_hash=password_hash,
        )
        return self._issue_token_pair(user)

    def login(self, payload: LoginRequest) -> AuthTokenPairResponse:
        user = self.repo.get_by_email(payload.email)
        if not user or not self.hasher.verify_password(
            payload.password, user.password_hash
        ):
            raise UnauthorizedError("Invalid email or password.")
        if not user.is_active:
            raise UnauthorizedError("This account has been deactivated.")

        self.repo.touch_last_login(user)
        return self._issue_token_pair(user)

    def refresh_session(self, refresh_token: str) -> AuthTokenPairResponse:
        claims = self.tokens.decode_refresh_token(refresh_token)
        if not claims.jti:
            raise UnauthorizedError("Refresh token is missing token ID.")

        stored = self.repo.get_refresh_token_by_jti(claims.jti)
        if not stored or stored.is_revoked:
            raise UnauthorizedError("Refresh token has been revoked or does not exist.")

        expected_hash = self.tokens.hash_token(refresh_token)
        if stored.token_hash != expected_hash:
            raise UnauthorizedError("Refresh token mismatch.")

        expires_at = stored.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            self.repo.revoke_refresh_token(stored)
            raise UnauthorizedError("Refresh token has expired.")

        user = self.repo.get_by_id(claims.sub)
        if not user or not user.is_active:
            raise UnauthorizedError("User account is no longer active.")

        # Rotate refresh token (revoke old, issue fresh pair)
        self.repo.revoke_refresh_token(stored)
        return self._issue_token_pair(user)

    def logout(self, refresh_token: str) -> None:
        try:
            claims = self.tokens.decode_refresh_token(refresh_token)
        except UnauthorizedError:
            # Logout is idempotent even if token is already expired
            return
        if not claims.jti:
            return
        stored = self.repo.get_refresh_token_by_jti(claims.jti)
        if stored and not stored.is_revoked:
            self.repo.revoke_refresh_token(stored)

    def get_profile(self, user_id: str) -> UserProfileResponse:
        user = self.repo.get_by_id(user_id)
        if not user:
            raise NotFoundError("User", user_id)
        return UserProfileResponse.model_validate(user)
