import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import Tuple

import bcrypt
import jwt
from jwt import ExpiredSignatureError, InvalidTokenError

from app.core.config import get_settings
from app.core.exceptions import UnauthorizedError
from app.modules.auth.schemas import TokenPayload


class BcryptPasswordHasher:
    """Password hashing & verification powered by salted bcrypt."""

    def __init__(self, rounds: int = 12) -> None:
        self.rounds = rounds

    def hash_password(self, plain_password: str) -> str:
        password_bytes = plain_password.encode("utf-8")
        salt = bcrypt.gensalt(rounds=self.rounds)
        return bcrypt.hashpw(password_bytes, salt).decode("utf-8")

    def verify_password(self, plain_password: str, password_hash: str) -> bool:
        try:
            return bcrypt.checkpw(
                plain_password.encode("utf-8"),
                password_hash.encode("utf-8"),
            )
        except (ValueError, TypeError):
            return False


class JwtTokenService:
    """Issues, verifies, and hashes JWT access & refresh tokens."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def access_expires_in_seconds(self) -> int:
        return self.settings.jwt_access_token_expire_minutes * 60

    def create_access_token(self, subject: str, email: str) -> str:
        now = datetime.now(timezone.utc)
        exp = now + timedelta(minutes=self.settings.jwt_access_token_expire_minutes)
        payload = {
            "sub": subject,
            "email": email,
            "token_type": "access",
            "iat": int(now.timestamp()),
            "exp": int(exp.timestamp()),
            "jti": str(uuid.uuid4()),
        }
        return jwt.encode(
            payload,
            self.settings.jwt_secret_key,
            algorithm=self.settings.jwt_algorithm,
        )

    def create_refresh_token(self, subject: str) -> Tuple[str, str, datetime]:
        now = datetime.now(timezone.utc)
        exp = now + timedelta(days=self.settings.jwt_refresh_token_expire_days)
        jti = str(uuid.uuid4())
        payload = {
            "sub": subject,
            "token_type": "refresh",
            "iat": int(now.timestamp()),
            "exp": int(exp.timestamp()),
            "jti": jti,
        }
        token = jwt.encode(
            payload,
            self.settings.jwt_secret_key,
            algorithm=self.settings.jwt_algorithm,
        )
        return token, jti, exp

    def _decode(self, token: str, expected_type: str) -> TokenPayload:
        try:
            raw = jwt.decode(
                token,
                self.settings.jwt_secret_key,
                algorithms=[self.settings.jwt_algorithm],
            )
        except ExpiredSignatureError as exc:
            raise UnauthorizedError("Token has expired.") from exc
        except InvalidTokenError as exc:
            raise UnauthorizedError("Invalid authentication token.") from exc

        try:
            parsed = TokenPayload.model_validate(raw)
        except Exception as exc:
            raise UnauthorizedError("Malformed authentication token payload.") from exc

        if parsed.token_type != expected_type:
            raise UnauthorizedError(f"Expected a {expected_type} token.")
        return parsed

    def decode_access_token(self, token: str) -> TokenPayload:
        return self._decode(token, expected_type="access")

    def decode_refresh_token(self, token: str) -> TokenPayload:
        return self._decode(token, expected_type="refresh")

    @staticmethod
    def hash_token(raw_token: str) -> str:
        return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
