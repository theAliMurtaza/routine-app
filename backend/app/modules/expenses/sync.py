from datetime import datetime, timezone
from typing import List

from sqlalchemy.orm import Session

from app.modules.expenses.models import Expense
from app.modules.expenses.repository import ExpenseRepository
from app.modules.expenses.schemas import (
    ExpenseResponse,
    ExpenseSyncBatchRequest,
    ExpenseSyncBatchResponse,
    ExpenseSyncConflict,
    ExpenseSyncItem,
)


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class ExpenseSyncService:
    """
    Offline-to-online batch synchronization engine.

    - Idempotent creates via `client_id`
    - Last-write-wins timestamp check with explicit conflict reporting when server is newer
    - Soft-delete tombstones returned in `server_changes` for multi-device consistency
    """

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ExpenseRepository(db)

    def _find_existing(self, user_id: str, item: ExpenseSyncItem) -> Expense | None:
        if item.server_id:
            found = self.repo.get_by_id(user_id, item.server_id, include_deleted=True)
            if found:
                return found
        return self.repo.get_by_client_id(user_id, item.client_id)

    def sync_batch(
        self, user_id: str, batch: ExpenseSyncBatchRequest
    ) -> ExpenseSyncBatchResponse:
        now = datetime.now(timezone.utc)
        applied_ids: List[str] = []
        id_mappings: dict[str, str] = {}
        conflicts: List[ExpenseSyncConflict] = []

        for item in batch.changes:
            existing = self._find_existing(user_id, item)

            if item.operation == "create":
                if not item.payload:
                    conflicts.append(
                        ExpenseSyncConflict(
                            client_id=item.client_id,
                            reason="Missing payload for create operation.",
                        )
                    )
                    continue

                if existing:
                    # Already synced previously (idempotent retry)
                    applied_ids.append(item.client_id)
                    id_mappings[item.client_id] = existing.id
                    continue

                payload = item.payload.model_copy(update={"client_id": item.client_id})
                created = self.repo.create(user_id, payload)
                applied_ids.append(item.client_id)
                id_mappings[item.client_id] = created.id

            elif item.operation == "update":
                if not item.payload:
                    conflicts.append(
                        ExpenseSyncConflict(
                            client_id=item.client_id,
                            reason="Missing payload for update operation.",
                        )
                    )
                    continue

                if not existing:
                    # Upsert if client created & updated while offline
                    payload = item.payload.model_copy(
                        update={"client_id": item.client_id}
                    )
                    created = self.repo.create(user_id, payload)
                    applied_ids.append(item.client_id)
                    id_mappings[item.client_id] = created.id
                    continue

                if _as_utc(existing.updated_at) > _as_utc(item.client_updated_at):
                    conflicts.append(
                        ExpenseSyncConflict(
                            client_id=item.client_id,
                            reason="Server version is newer than client change.",
                            server_record=ExpenseResponse.model_validate(existing),
                        )
                    )
                    id_mappings[item.client_id] = existing.id
                    continue

                existing.title = item.payload.title.strip()
                existing.amount = item.payload.amount
                existing.currency = item.payload.currency.upper().strip()
                existing.category = item.payload.category.strip()
                existing.spent_on = item.payload.spent_on
                existing.payment_method = item.payload.payment_method
                existing.notes = item.payload.notes.strip() if item.payload.notes else None
                existing.receipt_url = (
                    item.payload.receipt_url.strip() if item.payload.receipt_url else None
                )
                existing.is_recurring = item.payload.is_recurring
                existing.is_deleted = False
                existing.deleted_at = None
                existing.version += 1
                existing.updated_at = now
                self.db.commit()
                self.db.refresh(existing)

                applied_ids.append(item.client_id)
                id_mappings[item.client_id] = existing.id

            elif item.operation == "delete":
                if existing:
                    self.repo.soft_delete(user_id, existing.id)
                    id_mappings[item.client_id] = existing.id
                applied_ids.append(item.client_id)

        delta_models = self.repo.list_changes_since(user_id, batch.last_synced_at)
        server_changes = [ExpenseResponse.model_validate(e) for e in delta_models]

        return ExpenseSyncBatchResponse(
            server_time=now,
            applied_ids=applied_ids,
            id_mappings=id_mappings,
            conflicts=conflicts,
            server_changes=server_changes,
        )
