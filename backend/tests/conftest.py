import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import create_app

# Ensure all models (including User, RefreshToken, Expense) are registered
import app.models  # noqa: F401


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def raw_client(db_session):
    app = create_app()

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def client(raw_client):
    """Authenticated TestClient backed by a freshly registered real user & JWT."""
    reg = raw_client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alex Morgan",
            "email": "alex.morgan@spendflow.app",
            "password": "SpendFlow123",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    raw_client.headers.update({"Authorization": f"Bearer {token}"})
    return raw_client
