"""Initial agent-owned tables (tasks, budgets, user_preferences, device_tokens, scheduled_reminders).

NOTE: The `users` and `expenses` tables are intentionally excluded because
Authentication and Expense Management are reserved for manual implementation.

Revision ID: 20261219_0001
Revises:
Create Date: 2026-12-19 13:45:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261219_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tasks",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("category", sa.String(length=64), nullable=False, server_default="General"),
        sa.Column(
            "priority",
            sa.Enum("low", "medium", "high", "urgent", name="task_priority_enum"),
            nullable=False,
            server_default="medium",
        ),
        sa.Column(
            "status",
            sa.Enum("todo", "in_progress", "completed", "archived", name="task_status_enum"),
            nullable=False,
            server_default="todo",
        ),
        sa.Column("due_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("reminder_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("local_notification_id", sa.String(length=128), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_tasks_user_id", "tasks", ["user_id"])
    op.create_index("ix_tasks_user_status", "tasks", ["user_id", "status"])
    op.create_index("ix_tasks_user_due_date", "tasks", ["user_id", "due_date"])

    op.create_table(
        "budgets",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("category", sa.String(length=64), nullable=False),
        sa.Column("limit_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("currency", sa.String(length=8), nullable=False, server_default="USD"),
        sa.Column(
            "period",
            sa.Enum("weekly", "monthly", "quarterly", "yearly", name="budget_period_enum"),
            nullable=False,
            server_default="monthly",
        ),
        sa.Column("alert_threshold_pct", sa.Integer(), nullable=False, server_default="80"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_budgets_user_id", "budgets", ["user_id"])
    op.create_index("ix_budgets_user_category", "budgets", ["user_id", "category"])

    op.create_table(
        "user_preferences",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), nullable=False, unique=True),
        sa.Column(
            "theme_mode",
            sa.Enum("light", "dark", "system", name="theme_mode_enum"),
            nullable=False,
            server_default="system",
        ),
        sa.Column("currency_code", sa.String(length=8), nullable=False, server_default="USD"),
        sa.Column("default_alert_threshold_pct", sa.Integer(), nullable=False, server_default="80"),
        sa.Column("push_notifications_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("task_reminders_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("budget_alerts_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("weekly_summary_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("first_day_of_week", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_user_preferences_user_id", "user_preferences", ["user_id"], unique=True)

    op.create_table(
        "device_tokens",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("token", sa.String(length=512), nullable=False, unique=True),
        sa.Column("provider", sa.String(length=32), nullable=False, server_default="fcm"),
        sa.Column(
            "platform",
            sa.Enum("android", "ios", "web", name="device_platform_enum"),
            nullable=False,
            server_default="android",
        ),
        sa.Column("device_name", sa.String(length=120), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_device_tokens_user_id", "device_tokens", ["user_id"])
    op.create_index("ix_device_tokens_user_active", "device_tokens", ["user_id", "is_active"])

    op.create_table(
        "scheduled_reminders",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("trigger_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("channel", sa.String(length=32), nullable=False, server_default="task_reminders"),
        sa.Column("reference_type", sa.String(length=32), nullable=True),
        sa.Column("reference_id", sa.String(length=36), nullable=True),
        sa.Column(
            "status",
            sa.Enum("scheduled", "sent", "cancelled", "failed", name="reminder_status_enum"),
            nullable=False,
            server_default="scheduled",
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_scheduled_reminders_user_id", "scheduled_reminders", ["user_id"])
    op.create_index("ix_scheduled_reminders_user_status", "scheduled_reminders", ["user_id", "status"])
    op.create_index("ix_scheduled_reminders_trigger", "scheduled_reminders", ["trigger_at", "status"])


def downgrade() -> None:
    op.drop_table("scheduled_reminders")
    op.drop_table("device_tokens")
    op.drop_table("user_preferences")
    op.drop_table("budgets")
    op.drop_table("tasks")
