import { z } from 'zod';

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(180, 'Task title is too long'),
  description: z.string().trim().max(1000, 'Description is too long').optional().default(''),
  category: z.string().trim().min(1, 'Select a category'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  dueDate: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(val),
      'Use YYYY-MM-DD format (e.g. 2026-12-25)'
    ),
  enableReminder: z.boolean().default(false),
  reminderMinutesBefore: z.coerce.number().int().min(5).max(1440).default(30),
});

export type TaskFormSchemaValues = z.infer<typeof taskFormSchema>;

export const budgetFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Budget name must be at least 2 characters')
    .max(120, 'Budget name is too long'),
  category: z.string().trim().min(1, 'Select a category'),
  limitAmount: z
    .string()
    .trim()
    .refine((val) => {
      const n = Number(val);
      return Number.isFinite(n) && n > 0 && n <= 10_000_000;
    }, 'Enter a valid amount greater than 0'),
  period: z.enum(['weekly', 'monthly', 'quarterly', 'yearly']),
  alertThresholdPct: z
    .string()
    .trim()
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 10 && n <= 100;
    }, 'Alert threshold must be between 10% and 100%'),
});

export type BudgetFormSchemaValues = z.infer<typeof budgetFormSchema>;
