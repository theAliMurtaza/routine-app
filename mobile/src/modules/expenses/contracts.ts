/**
 * Empty Interfaces for the Expense Management Module (RESERVED FOR MANUAL IMPLEMENTATION).
 *
 * TODO(manual-expenses):
 * 1. Implement `SqliteExpenseRepository` conforming to `IExpenseSqliteRepository` using `expo-sqlite`.
 * 2. Implement `ExpenseSyncEngine` conforming to `IExpenseSyncEngine` for offline-to-online sync.
 * 3. Implement TanStack Query hooks conforming to `IExpenseQueryHooks` with optimistic updates.
 * 4. Implement `RealExpenseReadAdapter` conforming to `IExpenseReadAdapter` and swap it in
 *    `src/adapters/index.ts` so Dashboard, Budgets, Analytics, and Search use live expense data.
 */

import {
  ExpenseAnalyticsSnapshot,
  ExpenseQueryFilter,
  ExpenseRecord,
} from './types';
import { CreateExpenseDto, UpdateExpenseDto } from './api-contract';

/**
 * Read-only adapter consumed by Dashboard, Budgets, Spending Alerts, Analytics, and Search.
 * Currently backed by `MockExpenseAdapter`.
 */
export interface IExpenseReadAdapter {
  readonly isMock: boolean;
  getExpenses(filter?: ExpenseQueryFilter): ExpenseRecord[];
  getCategorySpend(category: string, periodDays?: number): number;
  getAnalyticsSnapshot(periodDays?: number): ExpenseAnalyticsSnapshot;
  searchExpenses(query: string, category?: string): ExpenseRecord[];
}

/**
 * Offline SQLite storage contract (`expo-sqlite`).
 */
export interface IExpenseSqliteRepository {
  initializeSchema(): Promise<void>;
  findAll(filter?: ExpenseQueryFilter): Promise<ExpenseRecord[]>;
  findById(id: string): Promise<ExpenseRecord | null>;
  upsert(record: ExpenseRecord): Promise<void>;
  markDeleted(id: string): Promise<void>;
  getPendingSyncRecords(): Promise<ExpenseRecord[]>;
  markSynced(clientId: string, serverId: string, version: number): Promise<void>;
}

/**
 * Offline-to-online synchronization engine contract.
 */
export interface IExpenseSyncEngine {
  syncNow(): Promise<{
    pushedCount: number;
    pulledCount: number;
    conflictCount: number;
    syncedAt: string;
  }>;
  getPendingCount(): Promise<number>;
  getLastSyncedAt(): Promise<string | null>;
}

/**
 * TanStack Query + Optimistic Update hooks contract.
 */
export interface IExpenseQueryHooks {
  useExpensesQuery(filter?: ExpenseQueryFilter): unknown;
  useCreateExpenseMutation(): { mutateAsync: (input: CreateExpenseDto) => Promise<ExpenseRecord> };
  useUpdateExpenseMutation(): {
    mutateAsync: (args: { id: string; input: UpdateExpenseDto }) => Promise<ExpenseRecord>;
  };
  useDeleteExpenseMutation(): { mutateAsync: (id: string) => Promise<void> };
}
