import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  BudgetFormInput,
  BudgetHealthStatus,
  BudgetItem,
  BudgetPeriod,
  BudgetWithUsage,
  SpendingAlert,
} from '@/types/budget';
import { expenseAdapter } from '@/adapters';
import { apiRequest } from '@/services/apiClient';

function periodToDays(period: BudgetPeriod): number {
  switch (period) {
    case 'weekly':
      return 7;
    case 'quarterly':
      return 90;
    case 'yearly':
      return 365;
    default:
      return 30;
  }
}

function buildInitialBudgets(): BudgetItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'budget-seed-1',
      name: 'Dining & Groceries',
      category: 'Food & Dining',
      limitAmount: 30000,
      currency: 'PKR',
      period: 'monthly',
      alertThresholdPct: 80,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'budget-seed-2',
      name: 'City Commute & Rides',
      category: 'Transport',
      limitAmount: 15000,
      currency: 'PKR',
      period: 'monthly',
      alertThresholdPct: 80,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'budget-seed-3',
      name: 'Utilities & Fiber',
      category: 'Bills & Utilities',
      limitAmount: 25000,
      currency: 'PKR',
      period: 'monthly',
      alertThresholdPct: 85,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'budget-seed-4',
      name: 'Shopping & Lifestyle',
      category: 'Shopping',
      limitAmount: 15000,
      currency: 'PKR',
      period: 'monthly',
      alertThresholdPct: 80,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'budget-seed-5',
      name: 'Entertainment & Media',
      category: 'Entertainment',
      limitAmount: 10000,
      currency: 'PKR',
      period: 'monthly',
      alertThresholdPct: 75,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function computeBudgetUsage(
  budget: BudgetItem,
  currencyOverride?: string
): BudgetWithUsage {
  const spentAmount = expenseAdapter.getCategorySpend(
    budget.category,
    periodToDays(budget.period)
  );
  const remainingAmount = Number((budget.limitAmount - spentAmount).toFixed(2));
  const utilizationPct =
    budget.limitAmount > 0
      ? Number(((spentAmount / budget.limitAmount) * 100).toFixed(1))
      : 0;

  let status: BudgetHealthStatus = 'healthy';
  if (utilizationPct >= 100) {
    status = 'exceeded';
  } else if (utilizationPct >= budget.alertThresholdPct) {
    status = 'warning';
  }

  return {
    ...budget,
    currency: currencyOverride ?? budget.currency,
    spentAmount,
    remainingAmount,
    utilizationPct,
    status,
    expenseSourceIsMock: expenseAdapter.isMock,
  };
}

interface BudgetState {
  budgets: BudgetItem[];
  isSyncing: boolean;

  fetchBudgetsFromServer: () => Promise<void>;
  addBudget: (input: BudgetFormInput, currency: string) => Promise<BudgetItem>;
  updateBudget: (id: string, input: Partial<BudgetFormInput>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  getBudgetsWithUsage: (currency?: string) => BudgetWithUsage[];
  getSpendingAlerts: (currency?: string) => SpendingAlert[];
}

export const useBudgetStore = create<BudgetState>()(
  persist(
    (set, get) => ({
      budgets: buildInitialBudgets(),
      isSyncing: false,

      fetchBudgetsFromServer: async () => {
        set({ isSyncing: true });
        try {
          const items = await apiRequest<
            Array<{
              id: string;
              name: string;
              category: string;
              limit_amount: string | number;
              currency: string;
              period: BudgetPeriod;
              alert_threshold_pct: number;
              is_active: boolean;
              created_at: string;
              updated_at: string;
            }>
          >('/budgets');

          if (Array.isArray(items) && items.length > 0) {
            set({
              budgets: items.map((b) => ({
                id: b.id,
                name: b.name,
                category: b.category,
                limitAmount: Number(b.limit_amount),
                currency: b.currency,
                period: b.period,
                alertThresholdPct: b.alert_threshold_pct,
                isActive: b.is_active,
                createdAt: b.created_at,
                updatedAt: b.updated_at,
              })),
            });
          }
        } catch {
          // Keep local budgets when backend is offline
        } finally {
          set({ isSyncing: false });
        }
      },

      addBudget: async (input, currency) => {
        const now = new Date().toISOString();
        const item: BudgetItem = {
          id: `budget-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: input.name.trim(),
          category: input.category,
          limitAmount: Number(input.limitAmount),
          currency,
          period: input.period,
          alertThresholdPct: Number(input.alertThresholdPct),
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({ budgets: [item, ...state.budgets] }));

        try {
          const created = await apiRequest<{ id: string }>('/budgets', {
            method: 'POST',
            body: JSON.stringify({
              name: item.name,
              category: item.category,
              limit_amount: item.limitAmount.toFixed(2),
              currency: item.currency,
              period: item.period,
              alert_threshold_pct: item.alertThresholdPct,
            }),
          });
          if (created?.id) {
            set((state) => ({
              budgets: state.budgets.map((b) =>
                b.id === item.id ? { ...b, id: created.id } : b
              ),
            }));
            return { ...item, id: created.id };
          }
        } catch {
          // Offline-friendly fallback
        }

        return item;
      },

      updateBudget: async (id, input) => {
        const existing = get().budgets.find((b) => b.id === id);
        if (!existing) return;

        const updated: BudgetItem = {
          ...existing,
          name: input.name !== undefined ? input.name.trim() : existing.name,
          category: input.category ?? existing.category,
          limitAmount:
            input.limitAmount !== undefined
              ? Number(input.limitAmount)
              : existing.limitAmount,
          period: input.period ?? existing.period,
          alertThresholdPct:
            input.alertThresholdPct !== undefined
              ? Number(input.alertThresholdPct)
              : existing.alertThresholdPct,
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          budgets: state.budgets.map((b) => (b.id === id ? updated : b)),
        }));

        try {
          await apiRequest(`/budgets/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              name: updated.name,
              category: updated.category,
              limit_amount: updated.limitAmount.toFixed(2),
              period: updated.period,
              alert_threshold_pct: updated.alertThresholdPct,
            }),
          });
        } catch {
          // Offline-friendly fallback
        }
      },

      deleteBudget: async (id) => {
        set((state) => ({ budgets: state.budgets.filter((b) => b.id !== id) }));
        try {
          await apiRequest(`/budgets/${id}`, { method: 'DELETE' });
        } catch {
          // Offline-friendly fallback
        }
      },

      getBudgetsWithUsage: (currency) =>
        get().budgets.map((b) => computeBudgetUsage(b, currency)),

      getSpendingAlerts: (currency) => {
        const enriched = get().getBudgetsWithUsage(currency);
        const alerts: SpendingAlert[] = [];

        for (const b of enriched) {
          if (!b.isActive) continue;
          if (b.utilizationPct >= 100) {
            alerts.push({
              budgetId: b.id,
              budgetName: b.name,
              category: b.category,
              severity: 'critical',
              limitAmount: b.limitAmount,
              spentAmount: b.spentAmount,
              utilizationPct: b.utilizationPct,
              thresholdPct: b.alertThresholdPct,
              currency: b.currency,
              message: `${b.name} has exceeded its ${b.period} limit (${b.utilizationPct.toFixed(0)}%).`,
            });
          } else if (b.utilizationPct >= b.alertThresholdPct) {
            alerts.push({
              budgetId: b.id,
              budgetName: b.name,
              category: b.category,
              severity: 'warning',
              limitAmount: b.limitAmount,
              spentAmount: b.spentAmount,
              utilizationPct: b.utilizationPct,
              thresholdPct: b.alertThresholdPct,
              currency: b.currency,
              message: `${b.name} reached ${b.utilizationPct.toFixed(0)}% of your ${b.alertThresholdPct}% alert threshold.`,
            });
          }
        }

        return alerts.sort((a, b) =>
          a.severity === b.severity
            ? b.utilizationPct - a.utilizationPct
            : a.severity === 'critical'
              ? -1
              : 1
        );
      },
    }),
    {
      name: 'spendflow-budgets-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ budgets: state.budgets }),
    }
  )
);
