from datetime import date
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.adapters.auth_adapter import CurrentUser, get_current_user
from app.core.database import get_db
from app.modules.expenses.models import PaymentMethod
from app.modules.expenses.schemas import (
    ExpenseCreate,
    ExpenseResponse,
    ExpenseSyncBatchRequest,
    ExpenseSyncBatchResponse,
    ExpenseUpdate,
)
from app.modules.expenses.service import ExpenseService
from app.schemas.common import MessageResponse, PaginatedResponse

router = APIRouter(prefix="/expenses", tags=["Expenses"])


@router.get("", response_model=PaginatedResponse[ExpenseResponse])
def list_expenses(
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    category: Optional[str] = Query(default=None),
    payment_method: Optional[PaymentMethod] = Query(default=None),
    min_amount: Optional[Decimal] = Query(default=None),
    max_amount: Optional[Decimal] = Query(default=None),
    search: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items, total = ExpenseService(db).list_expenses(
        current_user.id,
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
    return PaginatedResponse[ExpenseResponse](
        items=[ExpenseResponse.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ExpenseService(db).create_expense(current_user.id, payload)


@router.post("/sync", response_model=ExpenseSyncBatchResponse)
def sync_expenses(
    batch: ExpenseSyncBatchRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ExpenseService(db).sync_batch(current_user.id, batch)


@router.get("/{expense_id}", response_model=ExpenseResponse)
def get_expense(
    expense_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ExpenseService(db).get_expense(current_user.id, expense_id)


@router.patch("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: str,
    payload: ExpenseUpdate,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ExpenseService(db).update_expense(current_user.id, expense_id, payload)


@router.delete("/{expense_id}", response_model=MessageResponse)
def delete_expense(
    expense_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ExpenseService(db).delete_expense(current_user.id, expense_id)
    return MessageResponse(message="Expense deleted successfully.")
