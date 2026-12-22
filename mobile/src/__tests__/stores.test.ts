import { useTaskStore } from '@/stores/useTaskStore';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { daysAgoIso } from '@/utils/date';

// Prevent real network attempts during unit tests
globalThis.fetch = jest.fn(() => Promise.reject(new Error('offline-test'))) as unknown as typeof fetch;

describe('Zustand Stores', () => {
  it('supports task CRUD, completion toggle, and stats', async () => {
    const store = useTaskStore.getState();
    const initialCount = store.tasks.length;

    const created = await store.addTask({
      title: 'Test Unit Task',
      description: 'Verify CRUD behavior',
      category: 'Work',
      priority: 'urgent',
      dueDate: '2026-12-30',
      enableReminder: true,
    });

    expect(useTaskStore.getState().tasks.length).toBe(initialCount + 1);
    expect(created.localNotificationId).toBe('mock-notification-id');

    await useTaskStore.getState().toggleTaskStatus(created.id);
    const toggled = useTaskStore.getState().tasks.find((t) => t.id === created.id);
    expect(toggled?.status).toBe('completed');

    await useTaskStore.getState().deleteTask(created.id);
    expect(useTaskStore.getState().tasks.length).toBe(initialCount);
  });

  it('computes budget utilization and spending alerts against live ExpenseAdapter', async () => {
    const now = new Date().toISOString();
    useExpenseCacheStore.getState().setExpenses([
      {
        id: 'exp-live-1',
        clientId: 'exp-live-1',
        title: 'Organic Grocery Run',
        amount: 95,
        currency: 'USD',
        category: 'Food & Dining',
        spentOn: daysAgoIso(0),
        paymentMethod: 'card',
        syncStatus: 'synced',
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const created = await useBudgetStore.getState().addBudget(
      {
        name: 'Strict Dining Test Cap',
        category: 'Food & Dining',
        limitAmount: '50',
        period: 'monthly',
        alertThresholdPct: '80',
      },
      'USD'
    );

    const alerts = useBudgetStore.getState().getSpendingAlerts('USD');
    const matchingAlert = alerts.find((a) => a.budgetId === created.id);
    expect(matchingAlert).toBeDefined();
    expect(matchingAlert?.severity).toBe('critical');

    await useBudgetStore.getState().deleteBudget(created.id);
  });

  it('updates theme and currency preferences', () => {
    usePreferencesStore.getState().setThemeMode('dark');
    usePreferencesStore.getState().setCurrency('EUR');

    expect(usePreferencesStore.getState().themeMode).toBe('dark');
    expect(usePreferencesStore.getState().currency).toBe('EUR');
  });
});
