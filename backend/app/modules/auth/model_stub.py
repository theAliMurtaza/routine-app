"""
User Database Model Specification (STUB — NO SQLAlchemy Model Implemented).

RESERVED FOR MANUAL IMPLEMENTATION:
Create `app/modules/auth/models.py` defining the `User` (and optional `RefreshToken`)
SQLAlchemy 2.0 ORM model inheriting from `app.core.database.Base` and `TimestampMixin`.

TODO(manual-auth) Checklist:
- [ ] Define `__tablename__ = "users"`
- [ ] Columns:
      - id: UUID string primary key
      - email: String(255), unique=True, index=True, nullable=False
      - full_name: String(120), nullable=False
      - password_hash: String(255), nullable=False (bcrypt hash)
      - is_active: Boolean, default=True, nullable=False
      - is_verified: Boolean, default=False, nullable=False
      - last_login_at: DateTime(timezone=True), nullable=True
- [ ] (Optional) Define `refresh_tokens` table for server-side token revocation & rotation
- [ ] Import the model in `alembic/env.py` and generate a new Alembic migration
- [ ] Add ForeignKey("users.id", ondelete="CASCADE") to tasks, budgets,
      user_preferences, device_tokens, and scheduled_reminders in a follow-up migration
"""
