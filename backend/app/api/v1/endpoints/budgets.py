from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.adapters.auth_adapter import CurrentUser, get_current_user
from app.adapters.expense_adapter import IExpenseReadAdapter, get_expense_read_adapter
from app.core.database import get_db
from app.schemas.budget import (
    BudgetCreate,
    BudgetUpdate,
    BudgetWithUsageResponse,
    SpendingAlertResponse,
)
from app.schemas.common import MessageResponse
from app.services.budget_service import BudgetService

router = APIRouter(prefix="/budgets", tags=["Budgets & Alerts"])


@router.get("", response_model=List[BudgetWithUsageResponse])
def list_budgets(
    category: Optional[str] = Query(default=None),
    active_only: bool = Query(default=False),
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return BudgetService(db, expense_adapter).list_budgets(
        current_user.id, category=category, active_only=active_only
    )


@router.get("/alerts", response_model=List[SpendingAlertResponse])
def get_spending_alerts(
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return BudgetService(db, expense_adapter).get_spending_alerts(current_user.id)


@router.post("", response_model=BudgetWithUsageResponse, status_code=status.HTTP_201_CREATED)
def create_budget(
    payload: BudgetCreate,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return BudgetService(db, expense_adapter).create_budget(current_user.id, payload)


@router.get("/{budget_id}", response_model=BudgetWithUsageResponse)
def get_budget(
    budget_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return BudgetService(db, expense_adapter).get_budget(current_user.id, budget_id)


@router.patch("/{budget_id}", response_model=BudgetWithUsageResponse)
def update_budget(
    budget_id: str,
    payload: BudgetUpdate,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    return BudgetService(db, expense_adapter).update_budget(
        current_user.id, budget_id, payload
    )


@router.delete("/{budget_id}", response_model=MessageResponse)
def delete_budget(
    budget_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
    expense_adapter: IExpenseReadAdapter = Depends(get_expense_read_adapter),
):
    BudgetService(db, expense_adapter).delete_budget(current_user.id, budget_id)
    return MessageResponse(message="Budget deleted successfully.")
