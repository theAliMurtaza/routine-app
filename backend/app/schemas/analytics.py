from datetime import date
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel

from app.schemas.budget import BudgetWithUsageResponse, SpendingAlertResponse
from app.schemas.task import TaskResponse, TaskSummaryStats


class CategorySpendPoint(BaseModel):
    category: str
    total_amount: Decimal
    transaction_count: int
    percentage: float


class DailySpendSeriesPoint(BaseModel):
    day: date
    total_amount: Decimal


class PriorityBreakdownPoint(BaseModel):
    priority: str
    count: int


class DashboardOverviewResponse(BaseModel):
    period_start: date
    period_end: date
    total_spent: Decimal
    total_budget_limit: Decimal
    overall_budget_utilization_pct: float
    expense_transaction_count: int
    category_breakdown: List[CategorySpendPoint]
    daily_spending_trend: List[DailySpendSeriesPoint]
    task_stats: TaskSummaryStats
    upcoming_tasks: List[TaskResponse]
    active_alerts: List[SpendingAlertResponse]
    expense_source_is_mock: bool = True
    auth_source_is_mock: bool = True


class AnalyticsOverviewResponse(BaseModel):
    period_start: date
    period_end: date
    total_spent: Decimal
    average_daily_spend: Decimal
    top_category: Optional[str]
    category_breakdown: List[CategorySpendPoint]
    daily_spending_trend: List[DailySpendSeriesPoint]
    task_stats: TaskSummaryStats
    task_priority_breakdown: List[PriorityBreakdownPoint]
    budgets: List[BudgetWithUsageResponse]
    expense_source_is_mock: bool = True


class SearchExpenseHit(BaseModel):
    id: str
    title: str
    amount: Decimal
    category: str
    spent_on: date
    notes: Optional[str]
    is_mock: bool = True


class GlobalSearchResponse(BaseModel):
    query: str
    tasks: List[TaskResponse]
    budgets: List[BudgetWithUsageResponse]
    expenses: List[SearchExpenseHit]
