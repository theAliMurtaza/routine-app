import { IExpenseReadAdapter } from '@/modules/expenses/contracts';
import {
  CategorySpendSummary,
  DailySpendPoint,
  ExpenseAnalyticsSnapshot,
  ExpenseQueryFilter,
  ExpenseRecord,
} from '@/modules/expenses/types';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { daysAgoIso, formatShortDate } from '@/utils/date';

export class RealExpenseReadAdapter implements IExpenseReadAdapter {
  readonly isMock = false;

  getExpenses(filter?: ExpenseQueryFilter): ExpenseRecord[] {
    let items = [...useExpenseCacheStore.getState().expenses];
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
    const prevEndDate = daysAgoIso(periodDays);
    const prevStartDate = daysAgoIso(periodDays * 2 - 1);

    const items = this.getExpenses({ startDate });
    const prevItems = this.getExpenses({
      startDate: prevStartDate,
      endDate: prevEndDate,
    });

    const totalSpent = Number(
      items.reduce((acc, item) => acc + item.amount, 0).toFixed(2)
    );
    const previousPeriodSpent = Number(
      prevItems.reduce((acc, item) => acc + item.amount, 0).toFixed(2)
    );
    const percentChange =
      previousPeriodSpent > 0
        ? Number(
            (((totalSpent - previousPeriodSpent) / previousPeriodSpent) * 100).toFixed(1)
          )
        : 0;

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
      isMock: false,
    };
  }

  searchExpenses(query: string, category?: string): ExpenseRecord[] {
    return this.getExpenses({ search: query, category });
  }
}
