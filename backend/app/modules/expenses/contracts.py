"""
Empty Interfaces & Service Contracts for the Expense Management Module.

RESERVED FOR MANUAL IMPLEMENTATION:
Do NOT place business logic here. Implement concrete classes in dedicated files
(e.g., `models.py`, `repository.py`, `service.py`, `sync.py`, `router.py`)
following IMPLEMENTATION_GUIDE.md.
"""

from datetime import date
from typing import List, Optional, Protocol

from app.modules.expenses.schemas_contract import (
    ExpenseCreateContract,
    ExpenseFilterContract,
    ExpenseRecordContract,
    ExpenseSyncBatchRequestContract,
    ExpenseSyncBatchResponseContract,
    ExpenseUpdateContract,
)


class IExpenseRepository(Protocol):
    """Contract for Expense CRUD persistence in PostgreSQL via SQLAlchemy."""

    def list_expenses(
        self, user_id: str, filters: ExpenseFilterContract
    ) -> List[ExpenseRecordContract]: ...

    def get_by_id(
        self, user_id: str, expense_id: str
    ) -> Optional[ExpenseRecordContract]: ...

    def create(
        self, user_id: str, payload: ExpenseCreateContract
    ) -> ExpenseRecordContract: ...

    def update(
        self, user_id: str, expense_id: str, payload: ExpenseUpdateContract
    ) -> ExpenseRecordContract: ...

    def soft_delete(self, user_id: str, expense_id: str) -> None: ...


class IExpenseSyncService(Protocol):
    """Contract for offline-to-online SQLite <-> PostgreSQL synchronization."""

    def sync_batch(
        self, user_id: str, batch: ExpenseSyncBatchRequestContract
    ) -> ExpenseSyncBatchResponseContract: ...

    def list_changes_since(
        self, user_id: str, since_iso: str
    ) -> List[ExpenseRecordContract]: ...


class IExpenseService(Protocol):
    """High-level Expense Management service contract."""

    def create_expense(
        self, user_id: str, payload: ExpenseCreateContract
    ) -> ExpenseRecordContract: ...

    def update_expense(
        self, user_id: str, expense_id: str, payload: ExpenseUpdateContract
    ) -> ExpenseRecordContract: ...

    def delete_expense(self, user_id: str, expense_id: str) -> None: ...

    def get_expenses(
        self,
        user_id: str,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        category: Optional[str] = None,
    ) -> List[ExpenseRecordContract]: ...
