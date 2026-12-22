from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.modules.expenses.models import Expense, PaymentMethod
from app.modules.expenses.repository import ExpenseRepository
from app.modules.expenses.schemas import (
    ExpenseCreate,
    ExpenseSyncBatchRequest,
    ExpenseSyncBatchResponse,
    ExpenseUpdate,
)
from app.modules.expenses.sync import ExpenseSyncService


class ExpenseService:
    """High-level Expense Management service."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ExpenseRepository(db)
        self.sync_service = ExpenseSyncService(db)

    def list_expenses(
        self,
        user_id: str,
        *,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        category: Optional[str] = None,
        payment_method: Optional[PaymentMethod] = None,
        min_amount: Optional[Decimal] = None,
        max_amount: Optional[Decimal] = None,
        search: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Expense], int]:
        return self.repo.list_expenses(
            user_id,
            start_date=start_date,
            end_date=end_date,
            category=category,
            payment_method=payment_method,
            min_amount=min_amount,
            max_amount=max_amount,
            search=search,
            limit=limit,
            offset=offset,
        )

    def get_expense(self, user_id: str, expense_id: str) -> Expense:
        expense = self.repo.get_by_id(user_id, expense_id)
        if not expense:
            raise NotFoundError("Expense", expense_id)
        return expense

    def create_expense(self, user_id: str, payload: ExpenseCreate) -> Expense:
        return self.repo.create(user_id, payload)

    def update_expense(
        self, user_id: str, expense_id: str, payload: ExpenseUpdate
    ) -> Expense:
        return self.repo.update(user_id, expense_id, payload)

    def delete_expense(self, user_id: str, expense_id: str) -> None:
        self.repo.soft_delete(user_id, expense_id)

    def sync_batch(
        self, user_id: str, batch: ExpenseSyncBatchRequest
    ) -> ExpenseSyncBatchResponse:
        return self.sync_service.sync_batch(user_id, batch)
