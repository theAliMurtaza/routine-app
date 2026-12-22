from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "SpendFlow API"
    app_version: str = "1.0.0"
    environment: str = "development"
    debug: bool = True
    api_v1_prefix: str = "/api/v1"

    # Database (PostgreSQL in production/docker; supports sqlite for local tests)
    database_url: str = (
        "postgresql+psycopg://spendflow:spendflow_dev_password@localhost:5432/spendflow_db"
    )

    # CORS
    cors_origins: str = "http://localhost:8081,http://localhost:19006,http://localhost:3000"

    # Mock Adapter flags (false by default now that real Auth & Expense modules are live;
    # set true via .env only if you want isolated mock mode)
    auth_mock_mode: bool = False
    mock_user_id: str = "00000000-0000-4000-8000-000000000001"
    mock_user_email: str = "alex.morgan@spendflow.app"
    mock_user_name: str = "Alex Morgan"
    expense_mock_mode: bool = False

    # JWT Authentication settings
    jwt_secret_key: str = "dev-spendflow-change-me-32-byte-secret-key-2026"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30
    jwt_refresh_token_expire_days: int = 14

    # Firebase Cloud Messaging (FCM)
    fcm_enabled: bool = False
    fcm_credentials_path: str = ""

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @field_validator("environment")
    @classmethod
    def validate_environment(cls, value: str) -> str:
        allowed = {"development", "staging", "production", "test"}
        normalized = value.lower()
        if normalized not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of {allowed}")
        return normalized


@lru_cache
def get_settings() -> Settings:
    return Settings()
