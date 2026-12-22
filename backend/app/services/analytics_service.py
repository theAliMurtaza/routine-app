from datetime import date, timedelta
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adapters.expense_adapter import IExpenseReadAdapter
from app.models.task import Task, TaskPriority, TaskStatus
from app.schemas.analytics import (
    AnalyticsOverviewResponse,
    CategorySpendPoint,
    DailySpendSeriesPoint,
    DashboardOverviewResponse,
    GlobalSearchResponse,
    PriorityBreakdownPoint,
    SearchExpenseHit,
)
from app.schemas.task import TaskResponse
from app.services.budget_service import BudgetService
from app.services.task_service import TaskService


class AnalyticsService:
    def __init__(self, db: Session, expense_adapter: IExpenseReadAdapter) -> None:
        self.db = db
        self.expense_adapter = expense_adapter
        self.task_service = TaskService(db)
        self.budget_service = BudgetService(db, expense_adapter)

    def _build_category_breakdown(self, summary) -> List[CategorySpendPoint]:
        total = summary.total_spent
        points: List[CategorySpendPoint] = []
        for item in summary.by_category:
            pct = float((item.total_amount / total) * Decimal("100")) if total > 0 else 0.0
            points.append(
                CategorySpendPoint(
                    category=item.category,
                    total_amount=item.total_amount,
                    transaction_count=item.transaction_count,
                    percentage=round(pct, 1),
                )
            )
        return points

    def get_dashboard_overview(
        self, user_id: str, days: int = 30, auth_is_mock: bool = True
    ) -> DashboardOverviewResponse:
        end_date = date.today()
        start_date = end_date - timedelta(days=max(days - 1, 0))

        expense_summary = self.expense_adapter.get_summary(user_id, start_date, end_date)
        budgets = self.budget_service.list_budgets(user_id, active_only=True)
        alerts = self.budget_service.get_spending_alerts(user_id)
        task_stats = self.task_service.get_summary_stats(user_id)

        upcoming_tasks_models, _ = self.task_service.list_tasks(
            user_id, status=TaskStatus.TODO, limit=5
        )
        upcoming_tasks = [TaskResponse.model_validate(t) for t in upcoming_tasks_models]

        total_budget_limit = sum(
            (b.limit_amount for b in budgets), Decimal("0.00")
        )
        overall_util = (
            round(float((expense_summary.total_spent / total_budget_limit) * Decimal("100")), 1)
            if total_budget_limit > 0
            else 0.0
        )

        return DashboardOverviewResponse(
            period_start=start_date,
            period_end=end_date,
            total_spent=expense_summary.total_spent,
            total_budget_limit=total_budget_limit,
            overall_budget_utilization_pct=overall_util,
            expense_transaction_count=expense_summary.transaction_count,
            category_breakdown=self._build_category_breakdown(expense_summary),
            daily_spending_trend=[
                DailySpendSeriesPoint(day=p.day, total_amount=p.total_amount)
                for p in expense_summary.daily_trend
            ],
            task_stats=task_stats,
            upcoming_tasks=upcoming_tasks,
            active_alerts=alerts,
            expense_source_is_mock=expense_summary.is_mock,
            auth_source_is_mock=auth_is_mock,
        )

    def get_analytics_overview(
        self,
        user_id: str,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> AnalyticsOverviewResponse:
        resolved_end = end_date or date.today()
        resolved_start = start_date or (resolved_end - timedelta(days=29))
        span_days = max((resolved_end - resolved_start).days + 1, 1)

        expense_summary = self.expense_adapter.get_summary(
            user_id, resolved_start, resolved_end
        )
        category_breakdown = self._build_category_breakdown(expense_summary)
        top_category = category_breakdown[0].category if category_breakdown else None
        avg_daily = (expense_summary.total_spent / Decimal(span_days)).quantize(
            Decimal("0.01")
        )

        task_stats = self.task_service.get_summary_stats(user_id)
        tasks = list(self.db.scalars(select(Task).where(Task.user_id == user_id)).all())
        priority_breakdown = [
            PriorityBreakdownPoint(
                priority=p.value,
                count=sum(1 for t in tasks if t.priority == p),
            )
            for p in TaskPriority
        ]

        budgets = self.budget_service.list_budgets(user_id)

        return AnalyticsOverviewResponse(
            period_start=resolved_start,
            period_end=resolved_end,
            total_spent=expense_summary.total_spent,
            average_daily_spend=avg_daily,
            top_category=top_category,
            category_breakdown=category_breakdown,
            daily_spending_trend=[
                DailySpendSeriesPoint(day=p.day, total_amount=p.total_amount)
                for p in expense_summary.daily_trend
            ],
            task_stats=task_stats,
            task_priority_breakdown=priority_breakdown,
            budgets=budgets,
            expense_source_is_mock=expense_summary.is_mock,
        )

    def global_search(
        self,
        user_id: str,
        query: str,
        category: Optional[str] = None,
    ) -> GlobalSearchResponse:
        tasks_models, _ = self.task_service.list_tasks(
            user_id, search=query, category=category, limit=20
        )
        all_budgets = self.budget_service.list_budgets(user_id, category=category)
        q = query.strip().lower()
        matching_budgets = [
            b
            for b in all_budgets
            if not q or q in b.name.lower() or q in b.category.lower()
        ]
        expense_hits = self.expense_adapter.search_expenses(
            user_id, query=query, category=category, limit=20
        )

        return GlobalSearchResponse(
            query=query,
            tasks=[TaskResponse.model_validate(t) for t in tasks_models],
            budgets=matching_budgets,
            expenses=[
                SearchExpenseHit(
                    id=e.id,
                    title=e.title,
                    amount=e.amount,
                    category=e.category,
                    spent_on=e.spent_on,
                    notes=e.notes,
                    is_mock=getattr(self.expense_adapter, "is_mock", False),
                )
                for e in expense_hits
            ],
        )
