from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.preference import ThemeMode


class UserPreferenceUpdate(BaseModel):
    theme_mode: Optional[ThemeMode] = None
    currency_code: Optional[str] = Field(default=None, min_length=3, max_length=8)
    default_alert_threshold_pct: Optional[int] = Field(default=None, ge=10, le=100)
    push_notifications_enabled: Optional[bool] = None
    task_reminders_enabled: Optional[bool] = None
    budget_alerts_enabled: Optional[bool] = None
    weekly_summary_enabled: Optional[bool] = None
    first_day_of_week: Optional[int] = Field(default=None, ge=0, le=6)


class UserPreferenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    theme_mode: ThemeMode
    currency_code: str
    default_alert_threshold_pct: int
    push_notifications_enabled: bool
    task_reminders_enabled: bool
    budget_alerts_enabled: bool
    weekly_summary_enabled: bool
    first_day_of_week: int
    created_at: datetime
    updated_at: datetime
