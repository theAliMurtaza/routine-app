from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.adapters.auth_adapter import CurrentUser, get_current_user
from app.adapters.expense_adapter import IExpenseReadAdapter, get_expense_read_adapter
from app.core.database import get_db
from app.schemas.analytics import AnalyticsOverviewResponse, DashboardOverviewResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Dashboard & Analytics"])


@router.get("/dashboard", response_model=DashboardOverviewResponse)
def get_dashboard(
    days: int = Query(default=30, ge=7, le=365),
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return AnalyticsService(db, expense_adapter).get_dashboard_overview(
        current_user.id, days=days, auth_is_mock=current_user.is_mock
    )


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def get_analytics_overview(
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return AnalyticsService(db, expense_adapter).get_analytics_overview(
        current_user.id, start_date=start_date, end_date=end_date
    )
