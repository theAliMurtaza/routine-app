from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.adapters.auth_adapter import CurrentUser, get_current_user
from app.core.database import get_db
from app.modules.auth.schemas import (
    AuthTokenPairResponse,
    LoginRequest,
    LogoutRequest,
    RefreshTokenRequest,
    RegisterRequest,
    UserProfileResponse,
)
from app.modules.auth.service import AuthService
from app.schemas.common import MessageResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthTokenPairResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
):
    return AuthService(db).register(payload)


@router.post("/login", response_model=AuthTokenPairResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
):
    return AuthService(db).login(payload)


@router.post("/refresh", response_model=AuthTokenPairResponse)
def refresh_session(
    payload: RefreshTokenRequest,
    db: Session = Depends(get_db),
):
    return AuthService(db).refresh_session(payload.refresh_token)


@router.post("/logout", response_model=MessageResponse)
def logout(
    payload: LogoutRequest,
    db: Session = Depends(get_db),
):
    AuthService(db).logout(payload.refresh_token)
    return MessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserProfileResponse)
def get_me(
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return AuthService(db).get_profile(current_user.id)
