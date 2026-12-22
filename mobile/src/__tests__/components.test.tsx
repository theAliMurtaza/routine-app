import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { AppButton } from '@/components/ui/AppButton';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import { TaskCard } from '@/components/tasks/TaskCard';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { TaskItem } from '@/types/task';
import { BudgetWithUsage } from '@/types/budget';

describe('Reusable UI & Domain Components', () => {
  it('renders AppButton and triggers onPress', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(<AppButton label="Save Budget" onPress={onPress} />);
    await fireEvent.press(getByText('Save Budget'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders Badge and StatCard correctly', async () => {
    const { getByText } = await render(
      <>
        <Badge label="On Track" tone="emerald" />
        <StatCard label="Monthly Spend" value="$840" subtitle="10 txns" />
      </>
    );
    expect(getByText('On Track')).toBeTruthy();
    expect(getByText('Monthly Spend')).toBeTruthy();
    expect(getByText('$840')).toBeTruthy();
  });

  it('renders TaskCard and toggles completion', async () => {
    const onToggle = jest.fn();
    const task: TaskItem = {
      id: 't-1',
      title: 'Pay rent',
      category: 'Bills',
      priority: 'urgent',
      status: 'todo',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const { getByText, getByRole } = await render(
      <TaskCard task={task} onToggle={onToggle} />
    );
    expect(getByText('Pay rent')).toBeTruthy();
    expect(getByText('URGENT')).toBeTruthy();
    await fireEvent.press(getByRole('checkbox'));
    expect(onToggle).toHaveBeenCalledWith('t-1');
  });

  it('renders BudgetCard status and formatted usage', async () => {
    const budget: BudgetWithUsage = {
      id: 'b-1',
      name: 'Dining Cap',
      category: 'Food & Dining',
      limitAmount: 300,
      spentAmount: 270,
      remainingAmount: 30,
      utilizationPct: 90,
      status: 'warning',
      currency: 'USD',
      period: 'monthly',
      alertThresholdPct: 80,
      isActive: true,
      expenseSourceIsMock: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const { getByText } = await render(<BudgetCard budget={budget} currency="USD" />);
    expect(getByText('Dining Cap')).toBeTruthy();
    expect(getByText('Near Limit')).toBeTruthy();
  });
});
