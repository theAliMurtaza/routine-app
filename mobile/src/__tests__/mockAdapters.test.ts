import { MockAuthAdapter } from '@/adapters/mock/mockAuthAdapter';
import { MockExpenseAdapter } from '@/adapters/mock/mockExpenseAdapter';

describe('Mock Adapters', () => {
  it('provides a deterministic mock auth session', async () => {
    const auth = new MockAuthAdapter();
    const session = auth.getSession();
    expect(session.isAuthenticated).toBe(true);
    expect(session.isMockSession).toBe(true);
    expect(session.user?.email).toContain('@spendflow.app');
    expect(await auth.getAccessToken()).toBeTruthy();
  });

  it('provides deterministic expense analytics and search filtering', () => {
    const expenses = new MockExpenseAdapter();
    expect(expenses.isMock).toBe(true);

    const snapshot = expenses.getAnalyticsSnapshot(30);
    expect(snapshot.totalSpent).toBeGreaterThan(0);
    expect(snapshot.byCategory.length).toBeGreaterThan(0);
    expect(snapshot.dailyTrend).toHaveLength(7);

    const foodSpend = expenses.getCategorySpend('Food & Dining', 30);
    expect(foodSpend).toBeGreaterThan(0);

    const hits = expenses.searchExpenses('Whole Foods');
    expect(hits.length).toBe(1);
    expect(hits[0].category).toBe('Food & Dining');
  });
});
