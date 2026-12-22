# Backend Expense Management Module (Manual Implementation)

This folder is reserved exclusively for manual developer implementation.

## Contents
- `contracts.py` — Empty Python `Protocol` interfaces (`IExpenseRepository`, `IExpenseSyncService`, `IExpenseService`).
- `schemas_contract.py` — TypedDict request/response & offline sync contracts aligned with the mobile client.
- `model_stub.py` — Database schema specification & TODOs for the `Expense` SQLAlchemy model.
- `router_stub.py` — Endpoint contract & TODOs for `/api/v1/expenses/*`.

Once implemented, replace `MockExpenseReadAdapter` in `app/adapters/expense_adapter.py` so Budgets, Spending Alerts, Dashboard, Analytics, and Global Search automatically switch to live PostgreSQL expense data.

See the root [IMPLEMENTATION_GUIDE.md](../../../../IMPLEMENTATION_GUIDE.md) for full requirements, sequence, acceptance criteria, and documentation links.
