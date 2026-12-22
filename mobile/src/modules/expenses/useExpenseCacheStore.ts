import { create } from 'zustand';
import { ExpenseRecord } from '@/modules/expenses/types';
import { sqliteExpenseRepository } from '@/modules/expenses/sqliteRepository';

interface ExpenseCacheState {
  expenses: ExpenseRecord[];
  pendingCount: number;
  lastSyncedAt: string | null;
  isHydrated: boolean;
  isSyncing: boolean;

  hydrateFromSqlite: () => Promise<ExpenseRecord[]>;
  setExpenses: (expenses: ExpenseRecord[]) => void;
  upsertInCache: (record: ExpenseRecord) => void;
  removeFromCache: (id: string) => void;
  setSyncState: (patch: {
    pendingCount?: number;
    lastSyncedAt?: string | null;
    isSyncing?: boolean;
  }) => void;
}

export const useExpenseCacheStore = create<ExpenseCacheState>((set) => ({
  expenses: [],
  pendingCount: 0,
  lastSyncedAt: null,
  isHydrated: false,
  isSyncing: false,

  hydrateFromSqlite: async () => {
    try {
      await sqliteExpenseRepository.initializeSchema();
      const [rows, pending, lastSyncedAt] = await Promise.all([
        sqliteExpenseRepository.findAll(),
        sqliteExpenseRepository.getPendingSyncRecords(),
        sqliteExpenseRepository.getMetadata('last_synced_at'),
      ]);
      set({
        expenses: rows,
        pendingCount: pending.length,
        lastSyncedAt,
        isHydrated: true,
      });
      return rows;
    } catch {
      set({ isHydrated: true });
      return [];
    }
  },

  setExpenses: (expenses) => set({ expenses }),

  upsertInCache: (record) =>
    set((state) => {
      const idx = state.expenses.findIndex(
        (e) =>
          e.id === record.id ||
          (record.clientId && e.clientId === record.clientId)
      );
      let next: ExpenseRecord[];
      if (idx >= 0) {
        next = [...state.expenses];
        next[idx] = record;
      } else {
        next = [record, ...state.expenses];
      }
      next.sort((a, b) =>
        b.spentOn.localeCompare(a.spentOn) || b.createdAt.localeCompare(a.createdAt)
      );
      return { expenses: next };
    }),

  removeFromCache: (id) =>
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id && e.clientId !== id),
    })),

  setSyncState: (patch) => set((state) => ({ ...state, ...patch })),
}));
