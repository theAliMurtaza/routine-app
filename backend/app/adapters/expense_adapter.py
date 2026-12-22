"""
Read-Only Expense Adapter for Budget Utilization, Spending Alerts, Analytics & Search.

Uses `SqlAlchemyExpenseReadAdapter` backed by PostgreSQL/SQLAlchemy by default
(`EXPENSE_MOCK_MODE=false`), and keeps `MockExpenseReadAdapter` available when
`EXPENSE_MOCK_MODE=true`.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal
from typing import List, Optional

from fastapi import Depends
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.modules.expenses.models import Expense


@dataclass(frozen=True)
class ExpenseSnapshot:
    id: str
    title: str
    amount: Decimal
    category: str
    spent_on: date
    notes: Optional[str] = None
    payment_method: str = "card"


@dataclass(frozen=True)
class CategorySpendTotal:
    category: str
    total_amount: Decimal
    transaction_count: int


@dataclass(frozen=True)
class DailySpendPoint:
    day: date
    total_amount: Decimal


@dataclass(frozen=True)
class ExpenseReadSummary:
    total_spent: Decimal
    transaction_count: int
    by_category: List[CategorySpendTotal]
    daily_trend: List[DailySpendPoint]
    is_mock: bool = False


class IExpenseReadAdapter(ABC):
    """Contract consumed by Budgets, Spending Alerts, Analytics, and Search."""

    is_mock: bool = False

    @abstractmethod
    def get_category_spend(
        self,
        user_id: str,
        start_date: date,
        end_date: date,
        category: Optional[str] = None,
    ) -> Decimal:
        """Return total spend for a user in the given date window and optional category."""

    @abstractmethod
    def get_summary(
        self, user_id: str, start_date: date, end_date: date
    ) -> ExpenseReadSummary:
        """Return aggregated expense analytics for Dashboard and Analytics views."""

    @abstractmethod
    def search_expenses(
        self,
        user_id: str,
        query: str,
        category: Optional[str] = None,
        limit: int = 20,
    ) -> List[ExpenseSnapshot]:
        """Search read-only expense snapshots for global search."""


class SqlAlchemyExpenseReadAdapter(IExpenseReadAdapter):
    """Live PostgreSQL/SQLAlchemy implementation of IExpenseReadAdapter."""

    is_mock: bool = False

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_category_spend(
        self,
        user_id: str,
        start_date: date,
        end_date: date,
        category: Optional[str] = None,
    ) -> Decimal:
        stmt = select(func.coalesce(func.sum(Expense.amount), 0)).where(
            Expense.user_id == user_id,
            Expense.is_deleted.is_(False),
            Expense.spent_on >= start_date,
            Expense.spent_on <= end_date,
        )
        if category and category.lower() not in {"overall", "all"}:
            stmt = stmt.where(func.lower(Expense.category) == category.strip().lower())

        result = self.db.scalar(stmt)
        return Decimal(result or 0).quantize(Decimal("0.01"))

    def get_summary(
        self, user_id: str, start_date: date, end_date: date
    ) -> ExpenseReadSummary:
        items = list(
            self.db.scalars(
                select(Expense)
                .where(
                    Expense.user_id == user_id,
                    Expense.is_deleted.is_(False),
                    Expense.spent_on >= start_date,
                    Expense.spent_on <= end_date,
                )
                .order_by(Expense.spent_on.asc())
            ).all()
        )

        category_map: dict[str, tuple[Decimal, int]] = {}
        daily_map: dict[date, Decimal] = {}
        total_spent = Decimal("0.00")

        for item in items:
            amt = Decimal(item.amount)
            total_spent += amt
            prev_amt, prev_cnt = category_map.get(item.category, (Decimal("0.00"), 0))
            category_map[item.category] = (prev_amt + amt, prev_cnt + 1)
            daily_map[item.spent_on] = daily_map.get(item.spent_on, Decimal("0.00")) + amt

        by_category = [
            CategorySpendTotal(category=cat, total_amount=amt, transaction_count=cnt)
            for cat, (amt, cnt) in sorted(
                category_map.items(), key=lambda pair: pair[1][0], reverse=True
            )
        ]

        daily_trend = [
            DailySpendPoint(day=day_key, total_amount=amt)
            for day_key, amt in sorted(daily_map.items(), key=lambda pair: pair[0])
        ]

        return ExpenseReadSummary(
            total_spent=total_spent.quantize(Decimal("0.01")),
            transaction_count=len(items),
            by_category=by_category,
            daily_trend=daily_trend,
            is_mock=False,
        )

    def search_expenses(
        self,
        user_id: str,
        query: str,
        category: Optional[str] = None,
        limit: int = 20,
    ) -> List[ExpenseSnapshot]:
        stmt = select(Expense).where(
            Expense.user_id == user_id,
            Expense.is_deleted.is_(False),
        )
        if category:
            stmt = stmt.where(func.lower(Expense.category) == category.strip().lower())
        if query.strip():
            term = f"%{query.strip()}%"
            stmt = stmt.where(
                or_(
                    Expense.title.ilike(term),
                    Expense.category.ilike(term),
                    Expense.notes.ilike(term),
                )
            )
        rows = list(
            self.db.scalars(
                stmt.order_by(desc(Expense.spent_on), desc(Expense.created_at)).limit(limit)
            ).all()
        )
        return [
            ExpenseSnapshot(
                id=row.id,
                title=row.title,
                amount=Decimal(row.amount),
                category=row.category,
                spent_on=row.spent_on,
                notes=row.notes,
                payment_method=row.payment_method.value,
            )
            for row in rows
        ]


class MockExpenseReadAdapter(IExpenseReadAdapter):
    """Deterministic mock expense dataset available when EXPENSE_MOCK_MODE=true."""

    is_mock: bool = True

    def _build_mock_dataset(self) -> List[ExpenseSnapshot]:
        today = date.today()
        return [
            ExpenseSnapshot(
                id="mock-exp-01",
                title="Whole Foods Market",
                amount=Decimal("142.80"),
                category="Food & Dining",
                spent_on=today - timedelta(days=1),
                notes="Weekly organic groceries",
                payment_method="card",
            ),
            ExpenseSnapshot(
                id="mock-exp-02",
                title="Blue Bottle Coffee",
                amount=Decimal("18.50"),
                category="Food & Dining",
                spent_on=today - timedelta(days=2),
                notes="Morning oat latte & pastry",
                payment_method="wallet",
            ),
            ExpenseSnapshot(
                id="mock-exp-03",
                title="City Metro Monthly Pass",
                amount=Decimal("88.00"),
                category="Transport",
                spent_on=today - timedelta(days=3),
                notes="Commuter transit pass",
                payment_method="card",
            ),
            ExpenseSnapshot(
                id="mock-exp-05",
                title="Electric & Fiber Bundle",
                amount=Decimal("164.00"),
                category="Bills & Utilities",
                spent_on=today - timedelta(days=4),
                notes="Monthly home utilities",
                payment_method="bank_transfer",
            ),
        ]

    def get_category_spend(
        self,
        user_id: str,
        start_date: date,
        end_date: date,
        category: Optional[str] = None,
    ) -> Decimal:
        dataset = self._build_mock_dataset()
        total = Decimal("0.00")
        for item in dataset:
            if start_date <= item.spent_on <= end_date:
                if category is None or category.lower() in {"overall", "all"}:
                    total += item.amount
                elif item.category.lower() == category.lower():
                    total += item.amount
        return total

    def get_summary(
        self, user_id: str, start_date: date, end_date: date
    ) -> ExpenseReadSummary:
        dataset = [
            item
            for item in self._build_mock_dataset()
            if start_date <= item.spent_on <= end_date
        ]
        category_map: dict[str, tuple[Decimal, int]] = {}
        daily_map: dict[date, Decimal] = {}
        total_spent = Decimal("0.00")

        for item in dataset:
            total_spent += item.amount
            prev_amt, prev_cnt = category_map.get(item.category, (Decimal("0.00"), 0))
            category_map[item.category] = (prev_amt + item.amount, prev_cnt + 1)
            daily_map[item.spent_on] = daily_map.get(item.spent_on, Decimal("0.00")) + item.amount

        return ExpenseReadSummary(
            total_spent=total_spent,
            transaction_count=len(dataset),
            by_category=[
                CategorySpendTotal(category=cat, total_amount=amt, transaction_count=cnt)
                for cat, (amt, cnt) in sorted(
                    category_map.items(), key=lambda pair: pair[1][0], reverse=True
                )
            ],
            daily_trend=[
                DailySpendPoint(day=day_key, total_amount=amt)
                for day_key, amt in sorted(daily_map.items(), key=lambda pair: pair[0])
            ],
            is_mock=True,
        )

    def search_expenses(
        self,
        user_id: str,
        query: str,
        category: Optional[str] = None,
        limit: int = 20,
    ) -> List[ExpenseSnapshot]:
        q = query.strip().lower()
        results: List[ExpenseSnapshot] = []
        for item in self._build_mock_dataset():
            if category and item.category.lower() != category.lower():
                continue
            haystack = f"{item.title} {item.category} {item.notes or ''}".lower()
            if not q or q in haystack:
                results.append(item)
            if len(results) >= limit:
                break
        return results


def get_expense_read_adapter(db: Session = Depends(get_db)) -> IExpenseReadAdapter:
    settings = get_settings()
    if settings.expense_mock_mode:
        return MockExpenseReadAdapter()
    return SqlAlchemyExpenseReadAdapter(db)
