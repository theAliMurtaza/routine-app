import { budgetFormSchema, taskFormSchema } from '@/utils/validation';

describe('Zod validation schemas', () => {
  it('validates a valid task form payload', () => {
    const result = taskFormSchema.safeParse({
      title: 'Pay electricity bill',
      description: 'Before due date',
      category: 'Bills',
      priority: 'urgent',
      dueDate: '2026-12-28',
      enableReminder: true,
      reminderMinutesBefore: 30,
    });
    expect(result.success).toBe(true);
  });

  it('rejects a task with short title or invalid date format', () => {
    const badTitle = taskFormSchema.safeParse({
      title: 'A',
      category: 'General',
      priority: 'low',
      enableReminder: false,
    });
    expect(badTitle.success).toBe(false);

    const badDate = taskFormSchema.safeParse({
      title: 'Valid Task',
      category: 'General',
      priority: 'medium',
      dueDate: '25/12/2026',
      enableReminder: false,
    });
    expect(badDate.success).toBe(false);
  });

  it('validates budget form limits and alert threshold ranges', () => {
    const ok = budgetFormSchema.safeParse({
      name: 'Groceries Cap',
      category: 'Food & Dining',
      limitAmount: '400',
      period: 'monthly',
      alertThresholdPct: '85',
    });
    expect(ok.success).toBe(true);

    const invalidLimit = budgetFormSchema.safeParse({
      name: 'Groceries Cap',
      category: 'Food & Dining',
      limitAmount: '-10',
      period: 'monthly',
      alertThresholdPct: '85',
    });
    expect(invalidLimit.success).toBe(false);

    const invalidThreshold = budgetFormSchema.safeParse({
      name: 'Groceries Cap',
      category: 'Food & Dining',
      limitAmount: '400',
      period: 'monthly',
      alertThresholdPct: '5',
    });
    expect(invalidThreshold.success).toBe(false);
  });
});
