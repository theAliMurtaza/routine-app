"""
API Request/Response Data Contracts for the Expense Management Module.

Aligned with `mobile/src/modules/expenses/api-contract.ts` and
`backend/app/adapters/expense_adapter.py::IExpenseReadAdapter`.

TODO(manual-expenses): Convert or pair these contracts with Pydantic v2 validation schemas
when implementing the real Expense endpoints.
"""

from typing import List, Literal, Optional, TypedDict

PaymentMethodType = Literal["cash", "card", "bank_transfer", "wallet", "other"]
SyncOperationType = Literal["create", "update", "delete"]


class ExpenseCreateContract(TypedDict, total=False):
    client_id: str  # Client-generated UUID for idempotent offline sync
    title: str
    amount: str  # Decimal string (e.g., "42.50") to avoid IEEE-754 drift
    currency: str
    category: str
    spent_on: str  # ISO-8601 date "YYYY-MM-DD"
    payment_method: PaymentMethodType
    notes: Optional[str]
    receipt_url: Optional[str]
    is_recurring: bool


class ExpenseUpdateContract(TypedDict, total=False):
    title: str
    amount: str
    currency: str
    category: str
    spent_on: str
    payment_method: PaymentMethodType
    notes: Optional[str]
    receipt_url: Optional[str]
    is_recurring: bool
    client_updated_at: str  # Used for conflict resolution


class ExpenseRecordContract(TypedDict):
    id: str
    client_id: Optional[str]
    user_id: str
    title: str
    amount: str
    currency: str
    category: str
    spent_on: str
    payment_method: PaymentMethodType
    notes: Optional[str]
    receipt_url: Optional[str]
    is_recurring: bool
    is_deleted: bool
    version: int
    created_at: str
    updated_at: str


class ExpenseFilterContract(TypedDict, total=False):
    start_date: Optional[str]
    end_date: Optional[str]
    category: Optional[str]
    payment_method: Optional[PaymentMethodType]
    min_amount: Optional[str]
    max_amount: Optional[str]
    search: Optional[str]
    limit: int
    offset: int


class ExpenseSyncItemContract(TypedDict):
    operation: SyncOperationType
    client_id: str
    server_id: Optional[str]
    client_updated_at: str
    payload: Optional[ExpenseCreateContract]


class ExpenseSyncBatchRequestContract(TypedDict):
    last_synced_at: Optional[str]
    changes: List[ExpenseSyncItemContract]


class ExpenseSyncConflictContract(TypedDict):
    client_id: str
    reason: str
    server_record: Optional[ExpenseRecordContract]


class ExpenseSyncBatchResponseContract(TypedDict):
    server_time: str
    applied_ids: List[str]
    conflicts: List[ExpenseSyncConflictContract]
    server_changes: List[ExpenseRecordContract]
