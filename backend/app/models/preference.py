import enum
import uuid

from sqlalchemy import Boolean, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin


class ThemeMode(str, enum.Enum):
    LIGHT = "light"
    DARK = "dark"
    SYSTEM = "system"


class UserPreference(Base, TimestampMixin):
    __tablename__ = "user_preferences"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    theme_mode: Mapped[ThemeMode] = mapped_column(
        Enum(ThemeMode, name="theme_mode_enum"),
        nullable=False,
        default=ThemeMode.SYSTEM,
    )
    currency_code: Mapped[str] = mapped_column(String(8), nullable=False, default="PKR")
    default_alert_threshold_pct: Mapped[int] = mapped_column(Integer, nullable=False, default=80)
    push_notifications_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    task_reminders_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    budget_alerts_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    weekly_summary_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    first_day_of_week: Mapped[int] = mapped_column(Integer, nullable=False, default=1)  # 0=Sun, 1=Mon
