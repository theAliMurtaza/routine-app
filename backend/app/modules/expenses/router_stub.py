"""
Expense Management REST API Endpoint Contract (STUB — NO Functional Endpoints Implemented).

RESERVED FOR MANUAL IMPLEMENTATION:
Create `app/modules/expenses/router.py` implementing an `APIRouter(prefix="/expenses", tags=["Expenses"])`
and register it in `app/api/v1/router.py`.

Expected Endpoints:
- GET    /api/v1/expenses           -> ExpenseFilterContract  -> 200 PaginatedResponse[ExpenseRecordContract]
- POST   /api/v1/expenses           -> ExpenseCreateContract  -> 201 ExpenseRecordContract
- GET    /api/v1/expenses/{id}      ->                        -> 200 ExpenseRecordContract
- PATCH  /api/v1/expenses/{id}      -> ExpenseUpdateContract  -> 200 ExpenseRecordContract
- DELETE /api/v1/expenses/{id}      -> (soft delete)          -> 200 MessageResponse
- POST   /api/v1/expenses/sync      -> ExpenseSyncBatchRequestContract -> 200 ExpenseSyncBatchResponseContract

TODO(manual-expenses):
- [ ] Enforce user scoping via `current_user: CurrentUser = Depends(get_current_user)`
- [ ] Validate positive Decimal amounts & supported categories
- [ ] Use soft deletes (`is_deleted = True`) so offline mobile clients receive tombstones on sync
- [ ] Trigger budget threshold check after expense create/update to optionally dispatch FCM alert
- [ ] Wire `SqlAlchemyExpenseReadAdapter` into `app/adapters/expense_adapter.py` and set `EXPENSE_MOCK_MODE=false`
"""
