/**
 * Expense Management REST API Contract (RESERVED FOR MANUAL IMPLEMENTATION).
 * Do NOT implement HTTP calls, SQLite queries, or sync logic in this file.
 */

import { PaymentMethod } from './types';

export const EXPENSE_API_ENDPOINTS = {
  LIST_CREATE: '/expenses',
  DETAIL: (id: string) => `/expenses/${id}`,
  SYNC_BATCH: '/expenses/sync',
} as const;

export interface CreateExpenseDto {
  client_id?: string;
  title: string;
  amount: string; // Decimal string
  currency: string;
  category: string;
  spent_on: string; // YYYY-MM-DD
  payment_method: PaymentMethod;
  notes?: string | null;
  receipt_url?: string | null;
  is_recurring?: boolean;
}

export interface UpdateExpenseDto {
  title?: string;
  amount?: string;
  currency?: string;
  category?: string;
  spent_on?: string;
  payment_method?: PaymentMethod;
  notes?: string | null;
  receipt_url?: string | null;
  is_recurring?: boolean;
  client_updated_at?: string;
}

export interface ExpenseSyncChangeDto {
  operation: 'create' | 'update' | 'delete';
  client_id: string;
  server_id?: string | null;
  client_updated_at: string;
  payload?: CreateExpenseDto | null;
}

export interface ExpenseSyncBatchRequestDto {
  last_synced_at: string | null;
  changes: ExpenseSyncChangeDto[];
}

export interface ExpenseSyncBatchResponseDto {
  server_time: string;
  applied_ids: string[];
  conflicts: Array<{
    client_id: string;
    reason: string;
  }>;
  server_changes: Array<Record<string, unknown>>;
}
