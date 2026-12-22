from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.adapters.auth_adapter import CurrentUser, get_current_user
from app.adapters.expense_adapter import IExpenseReadAdapter, get_expense_read_adapter
from app.core.database import get_db
from app.schemas.analytics import GlobalSearchResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(default="", max_length=120),
    category: Optional[str] = Query(default=None),
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return AnalyticsService(db, expense_adapter).global_search(
        current_user.id, query=q, category=category
    )
