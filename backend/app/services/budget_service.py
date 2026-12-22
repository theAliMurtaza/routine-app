from datetime import date, timedelta
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.adapters.expense_adapter import IExpenseReadAdapter
from app.core.exceptions import NotFoundError
from app.models.budget import Budget, BudgetPeriod
from app.schemas.budget import (
    BudgetCreate,
    BudgetUpdate,
    BudgetWithUsageResponse,
    SpendingAlertResponse,
)


def _period_window(period: BudgetPeriod, reference: Optional[date] = None) -> Tuple[date, date]:
    today = reference or date.today()
    if period == BudgetPeriod.WEEKLY:
        start = today - timedelta(days=today.weekday())
        return start, start + timedelta(days=6)
    if period == BudgetPeriod.QUARTERLY:
        quarter_start_month = ((today.month - 1) // 3) * 3 + 1
        start = today.replace(month=quarter_start_month, day=1)
        return start, today
    if period == BudgetPeriod.YEARLY:
        return today.replace(month=1, day=1), today
    # Default: MONTHLY
    return today.replace(day=1), today


class BudgetService:
    def __init__(self, db: Session, expense_adapter: IExpenseReadAdapter) -> None:
        self.db = db
        self.expense_adapter = expense_adapter

    def _enrich_budget(self, budget: Budget) -> BudgetWithUsageResponse:
        start_date, end_date = _period_window(budget.period)
        spent = self.expense_adapter.get_category_spend(
            user_id=budget.user_id,
            start_date=start_date,
            end_date=end_date,
            category=budget.category,
        )
        limit_amt = Decimal(budget.limit_amount)
        remaining = limit_amt - spent
        utilization = float((spent / limit_amt) * Decimal("100")) if limit_amt > 0 else 0.0
        utilization = round(utilization, 1)

        if utilization >= 100.0:
            status = "exceeded"
        elif utilization >= float(budget.alert_threshold_pct):
            status = "warning"
        else:
            status = "healthy"

        return BudgetWithUsageResponse(
            id=budget.id,
            user_id=budget.user_id,
            name=budget.name,
            category=budget.category,
            limit_amount=limit_amt,
            spent_amount=spent,
            remaining_amount=remaining,
            utilization_pct=utilization,
            status=status,
            currency=budget.currency,
            period=budget.period,
            alert_threshold_pct=budget.alert_threshold_pct,
            is_active=budget.is_active,
            expense_source_is_mock=getattr(self.expense_adapter, "is_mock", False),
            created_at=budget.created_at,
            updated_at=budget.updated_at,
        )

    def list_budgets(
        self,
        user_id: str,
        *,
        category: Optional[str] = None,
        active_only: bool = False,
    ) -> List[BudgetWithUsageResponse]:
        stmt = select(Budget).where(Budget.user_id == user_id)
        if category:
            stmt = stmt.where(func.lower(Budget.category) == category.strip().lower())
        if active_only:
            stmt = stmt.where(Budget.is_active.is_(True))

        budgets = list(self.db.scalars(stmt.order_by(desc(Budget.created_at))).all())
        return [self._enrich_budget(b) for b in budgets]

    def get_budget_model(self, user_id: str, budget_id: str) -> Budget:
        budget = self.db.scalar(
            select(Budget).where(Budget.id == budget_id, Budget.user_id == user_id)
        )
        if not budget:
            raise NotFoundError("Budget", budget_id)
        return budget

    def get_budget(self, user_id: str, budget_id: str) -> BudgetWithUsageResponse:
        return self._enrich_budget(self.get_budget_model(user_id, budget_id))

    def create_budget(self, user_id: str, payload: BudgetCreate) -> BudgetWithUsageResponse:
        budget = Budget(
            user_id=user_id,
            name=payload.name.strip(),
            category=payload.category.strip(),
            limit_amount=payload.limit_amount,
            currency=payload.currency.upper().strip(),
            period=payload.period,
            alert_threshold_pct=payload.alert_threshold_pct,
            is_active=payload.is_active,
        )
        self.db.add(budget)
        self.db.commit()
        self.db.refresh(budget)
        return self._enrich_budget(budget)

    def update_budget(
        self, user_id: str, budget_id: str, payload: BudgetUpdate
    ) -> BudgetWithUsageResponse:
        budget = self.get_budget_model(user_id, budget_id)
        data = payload.model_dump(exclude_unset=True)
        for field, value in data.items():
            if field in {"name", "category"} and isinstance(value, str):
                value = value.strip()
            elif field == "currency" and isinstance(value, str):
                value = value.upper().strip()
            setattr(budget, field, value)

        self.db.commit()
        self.db.refresh(budget)
        return self._enrich_budget(budget)

    def delete_budget(self, user_id: str, budget_id: str) -> None:
        budget = self.get_budget_model(user_id, budget_id)
        self.db.delete(budget)
        self.db.commit()

    def get_spending_alerts(self, user_id: str) -> List[SpendingAlertResponse]:
        budgets = self.list_budgets(user_id, active_only=True)
        alerts: List[SpendingAlertResponse] = []

        for b in budgets:
            if b.utilization_pct >= 100.0:
                alerts.append(
                    SpendingAlertResponse(
                        budget_id=b.id,
                        budget_name=b.name,
                        category=b.category,
                        severity="critical",
                        limit_amount=b.limit_amount,
                        spent_amount=b.spent_amount,
                        utilization_pct=b.utilization_pct,
                        threshold_pct=b.alert_threshold_pct,
                        currency=b.currency,
                        message=(
                            f"{b.name} ({b.category}) exceeded its {b.period.value} limit "
                            f"at {b.utilization_pct:.1f}%."
                        ),
                    )
                )
            elif b.utilization_pct >= float(b.alert_threshold_pct):
                alerts.append(
                    SpendingAlertResponse(
                        budget_id=b.id,
                        budget_name=b.name,
                        category=b.category,
                        severity="warning",
                        limit_amount=b.limit_amount,
                        spent_amount=b.spent_amount,
                        utilization_pct=b.utilization_pct,
                        threshold_pct=b.alert_threshold_pct,
                        currency=b.currency,
                        message=(
                            f"{b.name} ({b.category}) reached {b.utilization_pct:.1f}% "
                            f"of your {b.alert_threshold_pct}% alert threshold."
                        ),
                    )
                )

        alerts.sort(key=lambda a: (0 if a.severity == "critical" else 1, -a.utilization_pct))
        return alerts
