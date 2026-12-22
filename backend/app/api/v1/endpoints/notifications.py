from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.adapters.auth_adapter import CurrentUser, get_current_user
from app.core.database import get_db
from app.schemas.common import MessageResponse
from app.schemas.notification import (
    DeviceTokenRegister,
    DeviceTokenResponse,
    PushDispatchResult,
    PushTestRequest,
    ScheduledReminderCreate,
    ScheduledReminderResponse,
)
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications & Reminders"])


@router.post(
    "/devices", response_model=DeviceTokenResponse, status_code=status.HTTP_201_CREATED
)
def register_device_token(
    payload: DeviceTokenRegister,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return NotificationService(db).register_device(current_user.id, payload)


@router.get("/devices", response_model=List[DeviceTokenResponse])
def list_device_tokens(
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return NotificationService(db).list_devices(current_user.id)


@router.delete("/devices/{device_id}", response_model=MessageResponse)
def unregister_device_token(
    device_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    NotificationService(db).unregister_device(current_user.id, device_id)
    return MessageResponse(message="Device unregistered successfully.")


@router.post(
    "/reminders",
    response_model=ScheduledReminderResponse,
    status_code=status.HTTP_201_CREATED,
)
def schedule_reminder(
    payload: ScheduledReminderCreate,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return NotificationService(db).schedule_reminder(current_user.id, payload)


@router.get("/reminders", response_model=List[ScheduledReminderResponse])
def list_reminders(
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return NotificationService(db).list_reminders(current_user.id)


@router.post("/reminders/{reminder_id}/cancel", response_model=ScheduledReminderResponse)
def cancel_reminder(
    reminder_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return NotificationService(db).cancel_reminder(current_user.id, reminder_id)


@router.post("/test-push", response_model=PushDispatchResult)
def dispatch_test_push(
    payload: PushTestRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return NotificationService(db).send_push_notification(
        current_user.id, payload.title, payload.body
    )
