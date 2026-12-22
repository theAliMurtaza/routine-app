from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.auth.models import RefreshToken, User


class UserRepository:
    """SQLAlchemy persistence for Users and RefreshTokens."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: str) -> Optional[User]:
        return self.db.scalar(select(User).where(User.id == user_id))

    def get_by_email(self, email: str) -> Optional[User]:
        normalized = email.strip().lower()
        return self.db.scalar(select(User).where(User.email == normalized))

    def create_user(self, email: str, full_name: str, password_hash: str) -> User:
        user = User(
            email=email.strip().lower(),
            full_name=full_name.strip(),
            password_hash=password_hash,
            is_active=True,
            is_verified=False,
            last_login_at=datetime.now(timezone.utc),
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def touch_last_login(self, user: User) -> User:
        user.last_login_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(user)
        return user

    def store_refresh_token(
        self,
        *,
        user_id: str,
        jti: str,
        token_hash: str,
        expires_at: datetime,
    ) -> RefreshToken:
        record = RefreshToken(
            user_id=user_id,
            jti=jti,
            token_hash=token_hash,
            expires_at=expires_at,
            is_revoked=False,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def get_refresh_token_by_jti(self, jti: str) -> Optional[RefreshToken]:
        return self.db.scalar(select(RefreshToken).where(RefreshToken.jti == jti))

    def revoke_refresh_token(self, record: RefreshToken) -> None:
        record.is_revoked = True
        record.revoked_at = datetime.now(timezone.utc)
        self.db.commit()

    def revoke_all_user_tokens(self, user_id: str) -> None:
        now = datetime.now(timezone.utc)
        tokens = list(
            self.db.scalars(
                select(RefreshToken).where(
                    RefreshToken.user_id == user_id,
                    RefreshToken.is_revoked.is_(False),
                )
            ).all()
        )
        for token in tokens:
            token.is_revoked = True
            token.revoked_at = now
        self.db.commit()
