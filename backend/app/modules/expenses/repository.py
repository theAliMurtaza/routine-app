from datetime import date, datetime, timezone
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.modules.expenses.models import Expense, PaymentMethod
from app.modules.expenses.schemas import ExpenseCreate, ExpenseUpdate


class ExpenseRepository:
    """User-scoped SQLAlchemy CRUD & delta query repository for Expenses."""

    def __init__(self, db: Session) -> None:
        self.db = db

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
        stmt = select(Expense).where(
            Expense.user_id == user_id,
            Expense.is_deleted.is_(False),
        )

        if start_date is not None:
            stmt = stmt.where(Expense.spent_on >= start_date)
        if end_date is not None:
            stmt = stmt.where(Expense.spent_on <= end_date)
        if category:
            stmt = stmt.where(func.lower(Expense.category) == category.strip().lower())
        if payment_method is not None:
            stmt = stmt.where(Expense.payment_method == payment_method)
        if min_amount is not None:
            stmt = stmt.where(Expense.amount >= min_amount)
        if max_amount is not None:
            stmt = stmt.where(Expense.amount <= max_amount)
        if search:
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Expense.title.ilike(term),
                    Expense.category.ilike(term),
                    Expense.notes.ilike(term),
                )
            )

        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = list(
            self.db.scalars(
                stmt.order_by(desc(Expense.spent_on), desc(Expense.created_at))
                .limit(limit)
                .offset(offset)
            ).all()
        )
        return items, total

    def get_by_id(
        self, user_id: str, expense_id: str, *, include_deleted: bool = False
    ) -> Optional[Expense]:
        stmt = select(Expense).where(
            Expense.id == expense_id, Expense.user_id == user_id
        )
        if not include_deleted:
            stmt = stmt.where(Expense.is_deleted.is_(False))
        return self.db.scalar(stmt)

    def get_by_client_id(self, user_id: str, client_id: str) -> Optional[Expense]:
        return self.db.scalar(
            select(Expense).where(
                Expense.user_id == user_id, Expense.client_id == client_id
            )
        )

    def create(self, user_id: str, payload: ExpenseCreate) -> Expense:
        # Idempotent creation for retried offline requests carrying client_id
        if payload.client_id:
            existing = self.get_by_client_id(user_id, payload.client_id)
            if existing:
                return existing

        expense = Expense(
            user_id=user_id,
            client_id=payload.client_id,
            title=payload.title.strip(),
            amount=payload.amount,
            currency=payload.currency.upper().strip(),
            category=payload.category.strip(),
            spent_on=payload.spent_on,
            payment_method=payload.payment_method,
            notes=payload.notes.strip() if payload.notes else None,
            receipt_url=payload.receipt_url.strip() if payload.receipt_url else None,
            is_recurring=payload.is_recurring,
            is_deleted=False,
            version=1,
        )
        self.db.add(expense)
        self.db.commit()
        self.db.refresh(expense)
        return expense

    def update(self, user_id: str, expense_id: str, payload: ExpenseUpdate) -> Expense:
        expense = self.get_by_id(user_id, expense_id)
        if not expense:
            raise NotFoundError("Expense", expense_id)

        data = payload.model_dump(exclude_unset=True, exclude={"client_updated_at"})
        for field, value in data.items():
            if field in {"title", "category"} and isinstance(value, str):
                value = value.strip()
            elif field == "currency" and isinstance(value, str):
                value = value.upper().strip()
            elif field in {"notes", "receipt_url"} and isinstance(value, str):
                value = value.strip() or None
            setattr(expense, field, value)

        expense.version += 1
        expense.updated_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(expense)
        return expense

    def soft_delete(self, user_id: str, expense_id: str) -> Expense:
        expense = self.get_by_id(user_id, expense_id, include_deleted=True)
        if not expense:
            raise NotFoundError("Expense", expense_id)

        if not expense.is_deleted:
            now = datetime.now(timezone.utc)
            expense.is_deleted = True
            expense.deleted_at = now
            expense.updated_at = now
            expense.version += 1
            self.db.commit()
            self.db.refresh(expense)
        return expense

    def list_changes_since(
        self, user_id: str, since: Optional[datetime]
    ) -> List[Expense]:
        stmt = select(Expense).where(Expense.user_id == user_id)
        if since is not None:
            stmt = stmt.where(Expense.updated_at > since)
        return list(
            self.db.scalars(stmt.order_by(Expense.updated_at.asc())).all()
        )
