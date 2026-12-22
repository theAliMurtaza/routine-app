from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.budget import BudgetPeriod


class BudgetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=64)
    limit_amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    currency: str = Field(default="PKR", min_length=3, max_length=8)
    period: BudgetPeriod = BudgetPeriod.MONTHLY
    alert_threshold_pct: int = Field(default=80, ge=10, le=100)
    is_active: bool = True


class BudgetUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    category: Optional[str] = Field(default=None, min_length=1, max_length=64)
    limit_amount: Optional[Decimal] = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    currency: Optional[str] = Field(default=None, min_length=3, max_length=8)
    period: Optional[BudgetPeriod] = None
    alert_threshold_pct: Optional[int] = Field(default=None, ge=10, le=100)
    is_active: Optional[bool] = None


class BudgetWithUsageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    name: str
    category: str
    limit_amount: Decimal
    spent_amount: Decimal
    remaining_amount: Decimal
    utilization_pct: float
    status: Literal["healthy", "warning", "exceeded"]
    currency: str
    period: BudgetPeriod
    alert_threshold_pct: int
    is_active: bool
    expense_source_is_mock: bool = True
    created_at: datetime
    updated_at: datetime


class SpendingAlertResponse(BaseModel):
    budget_id: str
    budget_name: str
    category: str
    severity: Literal["warning", "critical"]
    limit_amount: Decimal
    spent_amount: Decimal
    utilization_pct: float
    threshold_pct: int
    currency: str
    message: str
