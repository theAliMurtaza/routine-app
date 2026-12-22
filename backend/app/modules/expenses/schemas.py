from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.modules.expenses.models import PaymentMethod

SyncOperationType = Literal["create", "update", "delete"]


class ExpenseCreate(BaseModel):
    client_id: Optional[str] = Field(default=None, max_length=64)
    title: str = Field(..., min_length=1, max_length=180)
    amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    currency: str = Field(default="PKR", min_length=3, max_length=8)
    category: str = Field(..., min_length=1, max_length=64)
    spent_on: date
    payment_method: PaymentMethod = PaymentMethod.CARD
    notes: Optional[str] = Field(default=None, max_length=2000)
    receipt_url: Optional[str] = Field(default=None, max_length=512)
    is_recurring: bool = False


class ExpenseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=180)
    amount: Optional[Decimal] = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    currency: Optional[str] = Field(default=None, min_length=3, max_length=8)
    category: Optional[str] = Field(default=None, min_length=1, max_length=64)
    spent_on: Optional[date] = None
    payment_method: Optional[PaymentMethod] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    receipt_url: Optional[str] = Field(default=None, max_length=512)
    is_recurring: Optional[bool] = None
    client_updated_at: Optional[datetime] = None


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    client_id: Optional[str]
    user_id: str
    title: str
    amount: Decimal
    currency: str
    category: str
    spent_on: date
    payment_method: PaymentMethod
    notes: Optional[str]
    receipt_url: Optional[str]
    is_recurring: bool
    is_deleted: bool
    version: int
    created_at: datetime
    updated_at: datetime


class ExpenseSyncItem(BaseModel):
    operation: SyncOperationType
    client_id: str = Field(..., min_length=1, max_length=64)
    server_id: Optional[str] = None
    client_updated_at: datetime
    payload: Optional[ExpenseCreate] = None


class ExpenseSyncBatchRequest(BaseModel):
    last_synced_at: Optional[datetime] = None
    changes: List[ExpenseSyncItem] = Field(default_factory=list)


class ExpenseSyncConflict(BaseModel):
    client_id: str
    reason: str
    server_record: Optional[ExpenseResponse] = None


class ExpenseSyncBatchResponse(BaseModel):
    server_time: datetime
    applied_ids: List[str]
    id_mappings: dict[str, str]
    conflicts: List[ExpenseSyncConflict]
    server_changes: List[ExpenseResponse]
