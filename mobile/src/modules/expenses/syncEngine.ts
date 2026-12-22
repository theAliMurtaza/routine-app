import { IExpenseSyncEngine } from '@/modules/expenses/contracts';
import { ExpenseSyncChangeDto } from '@/modules/expenses/api-contract';
import { expenseApi, mapServerExpenseDto } from '@/modules/expenses/expenseApi';
import { sqliteExpenseRepository } from '@/modules/expenses/sqliteRepository';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';

const LAST_SYNC_KEY = 'last_synced_at';

export class ExpenseSyncEngine implements IExpenseSyncEngine {
  async getPendingCount(): Promise<number> {
    const pending = await sqliteExpenseRepository.getPendingSyncRecords();
    return pending.length;
  }

  async getLastSyncedAt(): Promise<string | null> {
    return sqliteExpenseRepository.getMetadata(LAST_SYNC_KEY);
  }

  async syncNow(): Promise<{
    pushedCount: number;
    pulledCount: number;
    conflictCount: number;
    syncedAt: string;
  }> {
    useExpenseCacheStore.getState().setSyncState({ isSyncing: true });

    try {
      await sqliteExpenseRepository.initializeSchema();
      const [pending, lastSyncedAt] = await Promise.all([
        sqliteExpenseRepository.getPendingSyncRecords(),
        this.getLastSyncedAt(),
      ]);

      const changes: ExpenseSyncChangeDto[] = pending.map((rec) => {
        const operation =
          rec.syncStatus === 'pending_delete'
            ? 'delete'
            : rec.syncStatus === 'pending_update'
              ? 'update'
              : 'create';

        return {
          operation,
          client_id: rec.clientId ?? rec.id,
          server_id: rec.id.startsWith('local-') ? null : rec.id,
          client_updated_at: rec.updatedAt,
          payload:
            operation === 'delete'
              ? null
              : {
                  client_id: rec.clientId ?? rec.id,
                  title: rec.title,
                  amount: rec.amount.toFixed(2),
                  currency: rec.currency,
                  category: rec.category,
                  spent_on: rec.spentOn,
                  payment_method: rec.paymentMethod,
                  notes: rec.notes ?? null,
                  receipt_url: rec.receiptUrl ?? null,
                  is_recurring: Boolean(rec.isRecurring),
                },
        };
      });

      const response = await expenseApi.syncBatch({
        last_synced_at: lastSyncedAt,
        changes,
      });

      // Mark applied local records as synced
      for (const appliedClientId of response.applied_ids) {
        const mappedServerId =
          response.id_mappings[appliedClientId] ?? appliedClientId;
        await sqliteExpenseRepository.markSynced(appliedClientId, mappedServerId, 1);
      }

      // Apply authoritative server changes & soft-delete tombstones
      let pulledCount = 0;
      for (const serverDto of response.server_changes) {
        if (serverDto.is_deleted) {
          await sqliteExpenseRepository.hardDelete(serverDto.id);
          if (serverDto.client_id) {
            await sqliteExpenseRepository.hardDelete(serverDto.client_id);
          }
        } else {
          const mapped = mapServerExpenseDto(serverDto);
          if (serverDto.client_id && serverDto.client_id !== serverDto.id) {
            await sqliteExpenseRepository.hardDelete(serverDto.client_id);
          }
          await sqliteExpenseRepository.upsert(mapped, false);
        }
        pulledCount += 1;
      }

      await sqliteExpenseRepository.setMetadata(LAST_SYNC_KEY, response.server_time);

      // Refresh reactive cache from SQLite
      await useExpenseCacheStore.getState().hydrateFromSqlite();

      return {
        pushedCount: response.applied_ids.length,
        pulledCount,
        conflictCount: response.conflicts.length,
        syncedAt: response.server_time,
      };
    } finally {
      const remainingPending = await this.getPendingCount().catch(() => 0);
      const latestSync = await this.getLastSyncedAt().catch(() => null);
      useExpenseCacheStore.getState().setSyncState({
        isSyncing: false,
        pendingCount: remainingPending,
        lastSyncedAt: latestSync,
      });
    }
  }
}

export const expenseSyncEngine = new ExpenseSyncEngine();
