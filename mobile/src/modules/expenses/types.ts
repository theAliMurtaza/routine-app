/**
 * Expense Management Domain Types (RESERVED FOR MANUAL IMPLEMENTATION).
 * Aligned with backend `app/modules/expenses/schemas_contract.py`.
 */

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'wallet' | 'other';
export type ExpenseSyncStatus = 'synced' | 'pending_create' | 'pending_update' | 'pending_delete' | 'conflict';

export interface ExpenseRecord {
  id: string;
  clientId?: string;
  title: string;
  amount: number;
  currency: string;
  category: string;
  spentOn: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string | null;
  receiptUrl?: string | null;
  isRecurring?: boolean;
  syncStatus: ExpenseSyncStatus;
  version?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseQueryFilter {
  startDate?: string;
  endDate?: string;
  category?: string;
  paymentMethod?: PaymentMethod;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

export interface CategorySpendSummary {
  category: string;
  totalAmount: number;
  transactionCount: number;
  percentage: number;
}

export interface DailySpendPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g., "Mon" or "Dec 14"
  totalAmount: number;
}

export interface ExpenseAnalyticsSnapshot {
  totalSpent: number;
  previousPeriodSpent: number;
  percentChange: number;
  transactionCount: number;
  averageTransaction: number;
  byCategory: CategorySpendSummary[];
  dailyTrend: DailySpendPoint[];
  isMock: boolean;
}
