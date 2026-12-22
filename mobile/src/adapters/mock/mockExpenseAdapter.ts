/**
 * Read-Only Mock Expense Adapter.
 *
 * Supplies deterministic, realistic expense data and aggregations so the
 * Dashboard, Budget Utilization / Spending Alerts, Analytics Charts, and
 * Global Search can be developed and tested independently until the manual
 * Expense Management Module is implemented.
 */

import { IExpenseReadAdapter } from '@/modules/expenses/contracts';
import {
  CategorySpendSummary,
  DailySpendPoint,
  ExpenseAnalyticsSnapshot,
  ExpenseQueryFilter,
  ExpenseRecord,
} from '@/modules/expenses/types';
import { daysAgoIso, formatShortDate } from '@/utils/date';

function buildMockExpenses(): ExpenseRecord[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'mock-exp-01',
      title: 'Whole Foods Market',
      amount: 142.8,
      currency: 'USD',
      category: 'Food & Dining',
      spentOn: daysAgoIso(0),
      paymentMethod: 'card',
      notes: 'Weekly organic groceries & fresh produce',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-02',
      title: 'Bistro Verde Dinner',
      amount: 78.6,
      currency: 'USD',
      category: 'Food & Dining',
      spentOn: daysAgoIso(1),
      paymentMethod: 'card',
      notes: 'Team milestone dinner',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-03',
      title: 'Blue Bottle Coffee',
      amount: 18.5,
      currency: 'USD',
      category: 'Food & Dining',
      spentOn: daysAgoIso(2),
      paymentMethod: 'wallet',
      notes: 'Oat latte and almond croissant',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-04',
      title: 'City Metro Monthly Pass',
      amount: 88.0,
      currency: 'USD',
      category: 'Transport',
      spentOn: daysAgoIso(2),
      paymentMethod: 'card',
      notes: 'Unlimited commuter transit pass',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-05',
      title: 'Electric & Fiber Bundle',
      amount: 164.0,
      currency: 'USD',
      category: 'Bills & Utilities',
      spentOn: daysAgoIso(3),
      paymentMethod: 'bank_transfer',
      notes: 'Monthly home electricity & 1Gbps internet',
      isRecurring: true,
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-06',
      title: 'Uber Airport Transfer',
      amount: 46.2,
      currency: 'USD',
      category: 'Transport',
      spentOn: daysAgoIso(4),
      paymentMethod: 'card',
      notes: 'Client onsite trip',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-07',
      title: 'Running Shoes & Gear',
      amount: 135.0,
      currency: 'USD',
      category: 'Shopping',
      spentOn: daysAgoIso(5),
      paymentMethod: 'card',
      notes: 'Trail running sneakers',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-08',
      title: 'Cinema IMAX Tickets',
      amount: 42.0,
      currency: 'USD',
      category: 'Entertainment',
      spentOn: daysAgoIso(5),
      paymentMethod: 'wallet',
      notes: 'Weekend movie night',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-09',
      title: 'Wellness Club & Pharmacy',
      amount: 92.4,
      currency: 'USD',
      category: 'Health',
      spentOn: daysAgoIso(6),
      paymentMethod: 'card',
      notes: 'Gym renewal and vitamins',
      isRecurring: true,
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-10',
      title: 'Cloud Storage & Music Suite',
      amount: 24.99,
      currency: 'USD',
      category: 'Entertainment',
      spentOn: daysAgoIso(9),
      paymentMethod: 'card',
      notes: 'Recurring digital subscriptions',
      isRecurring: true,
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-11',
      title: 'Artisan Bakery & Espresso',
      amount: 29.4,
      currency: 'USD',
      category: 'Food & Dining',
      spentOn: daysAgoIso(12),
      paymentMethod: 'cash',
      notes: 'Sunday brunch pastry box',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'mock-exp-12',
      title: 'Online TypeScript Workshop',
      amount: 65.0,
      currency: 'USD',
      category: 'Education',
      spentOn: daysAgoIso(15),
      paymentMethod: 'card',
      notes: 'Mobile architecture deep dive course',
      syncStatus: 'synced',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export class MockExpenseAdapter implements IExpenseReadAdapter {
  readonly isMock = true;

  getExpenses(filter?: ExpenseQueryFilter): ExpenseRecord[] {
    let items = buildMockExpenses();
    if (!filter) return items;

    if (filter.startDate) {
      items = items.filter((e) => e.spentOn >= filter.startDate!);
    }
    if (filter.endDate) {
      items = items.filter((e) => e.spentOn <= filter.endDate!);
    }
    if (filter.category && filter.category !== 'All') {
      items = items.filter(
        (e) => e.category.toLowerCase() === filter.category!.toLowerCase()
      );
    }
    if (filter.paymentMethod) {
      items = items.filter((e) => e.paymentMethod === filter.paymentMethod);
    }
    if (filter.minAmount !== undefined) {
      items = items.filter((e) => e.amount >= filter.minAmount!);
    }
    if (filter.maxAmount !== undefined) {
      items = items.filter((e) => e.amount <= filter.maxAmount!);
    }
    if (filter.search?.trim()) {
      const q = filter.search.trim().toLowerCase();
      items = items.filter((e) =>
        `${e.title} ${e.category} ${e.notes ?? ''}`.toLowerCase().includes(q)
      );
    }
    return items;
  }

  getCategorySpend(category: string, periodDays = 30): number {
    const startDate = daysAgoIso(periodDays - 1);
    const items = this.getExpenses({ startDate });
    const normalized = category.trim().toLowerCase();

    return Number(
      items
        .filter((e) =>
          normalized === 'overall' || normalized === 'all'
            ? true
            : e.category.toLowerCase() === normalized
        )
        .reduce((acc, e) => acc + e.amount, 0)
        .toFixed(2)
    );
  }

  getAnalyticsSnapshot(periodDays = 30): ExpenseAnalyticsSnapshot {
    const startDate = daysAgoIso(periodDays - 1);
    const items = this.getExpenses({ startDate });
    const totalSpent = Number(
      items.reduce((acc, item) => acc + item.amount, 0).toFixed(2)
    );
    const previousPeriodSpent = Number((totalSpent * 0.91).toFixed(2));
    const percentChange =
      previousPeriodSpent > 0
        ? Number((((totalSpent - previousPeriodSpent) / previousPeriodSpent) * 100).toFixed(1))
        : 0;

    // Category aggregation
    const catMap = new Map<string, { amount: number; count: number }>();
    for (const item of items) {
      const prev = catMap.get(item.category) ?? { amount: 0, count: 0 };
      catMap.set(item.category, {
        amount: prev.amount + item.amount,
        count: prev.count + 1,
      });
    }

    const byCategory: CategorySpendSummary[] = Array.from(catMap.entries())
      .map(([category, info]) => ({
        category,
        totalAmount: Number(info.amount.toFixed(2)),
        transactionCount: info.count,
        percentage:
          totalSpent > 0 ? Number(((info.amount / totalSpent) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    // Build 7-day trend points for clean interactive chart display
    const trendDays = Math.min(periodDays, 7);
    const dailyTrend: DailySpendPoint[] = [];
    for (let i = trendDays - 1; i >= 0; i--) {
      const iso = daysAgoIso(i);
      const dayTotal = items
        .filter((item) => item.spentOn === iso)
        .reduce((sum, item) => sum + item.amount, 0);
      const dayName = new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
        weekday: 'short',
      });
      dailyTrend.push({
        date: iso,
        label: trendDays <= 7 ? dayName : formatShortDate(iso),
        totalAmount: Number(dayTotal.toFixed(2)),
      });
    }

    return {
      totalSpent,
      previousPeriodSpent,
      percentChange,
      transactionCount: items.length,
      averageTransaction:
        items.length > 0 ? Number((totalSpent / items.length).toFixed(2)) : 0,
      byCategory,
      dailyTrend,
      isMock: true,
    };
  }

  searchExpenses(query: string, category?: string): ExpenseRecord[] {
    return this.getExpenses({ search: query, category });
  }
}
