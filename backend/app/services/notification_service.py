import logging
from typing import List

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.models.notification import DeviceToken, ReminderStatus, ScheduledReminder
from app.schemas.notification import (
    DeviceTokenRegister,
    PushDispatchResult,
    ScheduledReminderCreate,
)

logger = logging.getLogger("spendflow.notifications")


class NotificationService:
    """
    Manages device push token registration, scheduled reminders, and FCM dispatch.
    Gracefully runs in dry-run logging mode when FCM_ENABLED=false or firebase-admin
    credentials are not configured.
    """

    def __init__(self, db: Session) -> None:
        self.db = db
        self.settings = get_settings()

    def register_device(self, user_id: str, payload: DeviceTokenRegister) -> DeviceToken:
        existing = self.db.scalar(
            select(DeviceToken).where(DeviceToken.token == payload.token)
        )
        if existing:
            existing.user_id = user_id
            existing.provider = payload.provider
            existing.platform = payload.platform
            existing.device_name = payload.device_name
            existing.is_active = True
            self.db.commit()
            self.db.refresh(existing)
            return existing

        device = DeviceToken(
            user_id=user_id,
            token=payload.token,
            provider=payload.provider,
            platform=payload.platform,
            device_name=payload.device_name,
            is_active=True,
        )
        self.db.add(device)
        self.db.commit()
        self.db.refresh(device)
        return device

    def list_devices(self, user_id: str) -> List[DeviceToken]:
        return list(
            self.db.scalars(
                select(DeviceToken)
                .where(DeviceToken.user_id == user_id, DeviceToken.is_active.is_(True))
                .order_by(desc(DeviceToken.updated_at))
            ).all()
        )

    def unregister_device(self, user_id: str, device_id: str) -> None:
        device = self.db.scalar(
            select(DeviceToken).where(
                DeviceToken.id == device_id, DeviceToken.user_id == user_id
            )
        )
        if not device:
            raise NotFoundError("DeviceToken", device_id)
        device.is_active = False
        self.db.commit()

    def schedule_reminder(
        self, user_id: str, payload: ScheduledReminderCreate
    ) -> ScheduledReminder:
        reminder = ScheduledReminder(
            user_id=user_id,
            title=payload.title.strip(),
            body=payload.body.strip(),
            trigger_at=payload.trigger_at,
            channel=payload.channel,
            reference_type=payload.reference_type,
            reference_id=payload.reference_id,
            status=ReminderStatus.SCHEDULED,
        )
        self.db.add(reminder)
        self.db.commit()
        self.db.refresh(reminder)
        return reminder

    def list_reminders(self, user_id: str) -> List[ScheduledReminder]:
        return list(
            self.db.scalars(
                select(ScheduledReminder)
                .where(ScheduledReminder.user_id == user_id)
                .order_by(ScheduledReminder.trigger_at.asc())
            ).all()
        )

    def cancel_reminder(self, user_id: str, reminder_id: str) -> ScheduledReminder:
        reminder = self.db.scalar(
            select(ScheduledReminder).where(
                ScheduledReminder.id == reminder_id, ScheduledReminder.user_id == user_id
            )
        )
        if not reminder:
            raise NotFoundError("ScheduledReminder", reminder_id)
        reminder.status = ReminderStatus.CANCELLED
        self.db.commit()
        self.db.refresh(reminder)
        return reminder

    def send_push_notification(
        self, user_id: str, title: str, body: str
    ) -> PushDispatchResult:
        devices = self.list_devices(user_id)
        if not devices:
            return PushDispatchResult(
                dispatched_count=0,
                fcm_enabled=self.settings.fcm_enabled,
                mode="no_devices",
                detail="No active device tokens registered for this user.",
            )

        if not self.settings.fcm_enabled:
            logger.info(
                "[FCM DRY-RUN] Would dispatch '%s' to %d device(s) for user %s",
                title,
                len(devices),
                user_id,
            )
            return PushDispatchResult(
                dispatched_count=len(devices),
                fcm_enabled=False,
                mode="dry_run",
                detail="Logged notification payload in dry-run mode (FCM_ENABLED=false).",
            )

        # Live FCM integration via firebase-admin when enabled & configured
        try:
            import firebase_admin  # type: ignore
            from firebase_admin import credentials, messaging  # type: ignore

            if not firebase_admin._apps:
                cred = credentials.Certificate(self.settings.fcm_credentials_path)
                firebase_admin.initialize_app(cred)

            tokens = [d.token for d in devices]
            message = messaging.MulticastMessage(
                notification=messaging.Notification(title=title, body=body),
                tokens=tokens,
            )
            batch_resp = messaging.send_each_for_multicast(message)
            return PushDispatchResult(
                dispatched_count=batch_resp.success_count,
                fcm_enabled=True,
                mode="fcm_live",
                detail=f"Sent via FCM: {batch_resp.success_count} succeeded, {batch_resp.failure_count} failed.",
            )
        except Exception as exc:  # pragma: no cover - depends on external FCM credentials
            logger.warning("FCM dispatch failed, falling back to log: %s", exc)
            return PushDispatchResult(
                dispatched_count=0,
                fcm_enabled=True,
                mode="fcm_error",
                detail=f"FCM dispatch failed: {exc}",
            )
