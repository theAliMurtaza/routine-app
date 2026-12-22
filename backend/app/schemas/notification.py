from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.notification import DevicePlatform, ReminderStatus


class DeviceTokenRegister(BaseModel):
    token: str = Field(..., min_length=10, max_length=512)
    provider: str = Field(default="fcm", pattern="^(fcm|expo)$")
    platform: DevicePlatform = DevicePlatform.ANDROID
    device_name: Optional[str] = Field(default=None, max_length=120)


class DeviceTokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    token: str
    provider: str
    platform: DevicePlatform
    device_name: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ScheduledReminderCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    body: str = Field(..., min_length=1, max_length=1000)
    trigger_at: datetime
    channel: str = Field(default="task_reminders", max_length=32)
    reference_type: Optional[str] = Field(default=None, max_length=32)
    reference_id: Optional[str] = Field(default=None, max_length=36)


class ScheduledReminderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    title: str
    body: str
    trigger_at: datetime
    channel: str
    reference_type: Optional[str]
    reference_id: Optional[str]
    status: ReminderStatus
    created_at: datetime
    updated_at: datetime


class PushTestRequest(BaseModel):
    title: str = Field(default="SpendFlow Test Alert", max_length=180)
    body: str = Field(
        default="Push notification infrastructure is connected.", max_length=500
    )


class PushDispatchResult(BaseModel):
    dispatched_count: int
    fcm_enabled: bool
    mode: str
    detail: str
