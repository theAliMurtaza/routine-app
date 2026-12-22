import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { loginSchema, registerSchema } from '@/modules/auth/validation';
import { tokenStorage } from '@/modules/auth/tokenStorage';
import { routeGuard } from '@/modules/auth/useProtectedRoute';
import { expenseFormSchema } from '@/modules/expenses/validation';
import { RealExpenseReadAdapter } from '@/modules/expenses/realExpenseAdapter';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { ExpenseCard } from '@/components/expenses/ExpenseCard';
import { daysAgoIso } from '@/utils/date';
import { ExpenseRecord } from '@/modules/expenses/types';

describe('Authentication Module', () => {
  it('validates login and registration Zod schemas', () => {
    expect(
      loginSchema.safeParse({ email: 'alex@spendflow.app', password: 'secret' }).success
    ).toBe(true);
    expect(loginSchema.safeParse({ email: 'invalid-email', password: '' }).success).toBe(
      false
    );

    expect(
      registerSchema.safeParse({
        fullName: 'Alex Morgan',
        email: 'alex@spendflow.app',
        password: 'Password1',
        confirmPassword: 'Password1',
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        fullName: 'Alex Morgan',
        email: 'alex@spendflow.app',
        password: 'Password1',
        confirmPassword: 'Different1',
      }).success
    ).toBe(false);
  });

  it('saves, reads, and clears tokens in SecureStoreTokenStorage', async () => {
    await tokenStorage.saveTokens({
      accessToken: 'jwt-access-123',
      refreshToken: 'jwt-refresh-456',
      tokenType: 'bearer',
      expiresInSeconds: 1800,
    });

    expect(await tokenStorage.getAccessToken()).toBe('jwt-access-123');
    expect(await tokenStorage.getRefreshToken()).toBe('jwt-refresh-456');

    await tokenStorage.clearTokens();
    expect(await tokenStorage.getAccessToken()).toBeNull();
    expect(await tokenStorage.getRefreshToken()).toBeNull();
  });

  it('enforces protected route redirects cleanly', () => {
    const loggedOut = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      isMockSession: false,
    };
    expect(routeGuard.getRedirectTarget('/(tabs)/tasks', loggedOut)).toBe('/(auth)/login');
    expect(routeGuard.getRedirectTarget('/(auth)/login', loggedOut)).toBeNull();

    const loggedIn = {
      isAuthenticated: true,
      isLoading: false,
      user: null,
      isMockSession: false,
    };
    expect(routeGuard.getRedirectTarget('/(auth)/login', loggedIn)).toBe('/(tabs)');
    expect(routeGuard.getRedirectTarget('/(tabs)/expenses', loggedIn)).toBeNull();
  });
});

describe('Expense Management Module', () => {
  it('validates expense form schema', () => {
    expect(
      expenseFormSchema.safeParse({
        title: 'Coffee Shop',
        amount: '12.50',
        category: 'Food & Dining',
        spentOn: '2026-12-22',
        paymentMethod: 'card',
        notes: 'Latte',
        isRecurring: false,
      }).success
    ).toBe(true);

    expect(
      expenseFormSchema.safeParse({
        title: 'X',
        amount: '-5',
        category: 'Food & Dining',
        spentOn: '22-12-2026',
        paymentMethod: 'card',
      }).success
    ).toBe(false);
  });

  it('computes live analytics and search from RealExpenseReadAdapter', () => {
    const now = new Date().toISOString();
    useExpenseCacheStore.getState().setExpenses([
      {
        id: 'e-1',
        title: 'Whole Foods',
        amount: 120,
        currency: 'USD',
        category: 'Food & Dining',
        spentOn: daysAgoIso(0),
        paymentMethod: 'card',
        syncStatus: 'synced',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e-2',
        title: 'Metro Pass',
        amount: 60,
        currency: 'USD',
        category: 'Transport',
        spentOn: daysAgoIso(1),
        paymentMethod: 'wallet',
        syncStatus: 'pending_create',
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const adapter = new RealExpenseReadAdapter();
    expect(adapter.isMock).toBe(false);
    expect(adapter.getCategorySpend('Food & Dining', 30)).toBe(120);

    const snapshot = adapter.getAnalyticsSnapshot(30);
    expect(snapshot.totalSpent).toBe(180);
    expect(snapshot.transactionCount).toBe(2);
    expect(snapshot.byCategory[0].category).toBe('Food & Dining');

    expect(adapter.searchExpenses('Metro')).toHaveLength(1);
  });

  it('renders ExpenseCard with pending sync badge and edit/delete triggers', async () => {
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    const record: ExpenseRecord = {
      id: 'local-1',
      title: 'Fiber Internet',
      amount: 79.99,
      currency: 'USD',
      category: 'Bills & Utilities',
      spentOn: '2026-12-22',
      paymentMethod: 'bank_transfer',
      isRecurring: true,
      syncStatus: 'pending_create',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const { getByText, getByLabelText } = await render(
      <ExpenseCard
        expense={record}
        currency="USD"
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(getByText('Fiber Internet')).toBeTruthy();
    expect(getByText('$79.99')).toBeTruthy();
    expect(getByText('Pending sync')).toBeTruthy();

    await fireEvent.press(getByLabelText('Edit Fiber Internet'));
    expect(onEdit).toHaveBeenCalledWith(record);

    await fireEvent.press(getByLabelText('Delete Fiber Internet'));
    expect(onDelete).toHaveBeenCalledWith(record);
  });
});
