"""
Expense Database Model Specification (STUB — NO SQLAlchemy Model Implemented).

RESERVED FOR MANUAL IMPLEMENTATION:
Create `app/modules/expenses/models.py` defining the `Expense` SQLAlchemy 2.0 ORM model
inheriting from `app.core.database.Base` and `TimestampMixin`.

TODO(manual-expenses) Checklist:
- [ ] Define `__tablename__ = "expenses"`
- [ ] Columns:
      - id: UUID string primary key
      - client_id: String(36), nullable=True, unique per user (for idempotent offline sync)
      - user_id: String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True
      - title: String(180), nullable=False
      - amount: Numeric(12, 2), nullable=False (check constraint amount > 0)
      - currency: String(8), nullable=False, default="USD"
      - category: String(64), nullable=False, index=True
      - spent_on: Date, nullable=False, index=True
      - payment_method: Enum/String(32), nullable=False, default="card"
      - notes: Text, nullable=True
      - receipt_url: String(512), nullable=True
      - is_recurring: Boolean, default=False, nullable=False
      - is_deleted: Boolean, default=False, nullable=False (soft delete for sync tombstones)
      - deleted_at: DateTime(timezone=True), nullable=True
      - version: Integer, default=1, nullable=False (optimistic locking / sync conflict check)
- [ ] Add composite indexes: (user_id, spent_on), (user_id, category), (user_id, updated_at)
- [ ] Import the model in `alembic/env.py` and generate a new Alembic migration
- [ ] Implement a real `SqlAlchemyExpenseReadAdapter(IExpenseReadAdapter)` and wire it
      into `app/adapters/expense_adapter.py::get_expense_read_adapter`
"""
