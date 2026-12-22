import { z } from 'zod';

export const expenseFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Expense title must be at least 2 characters')
    .max(180, 'Expense title is too long'),
  amount: z
    .string()
    .trim()
    .refine((val) => {
      const n = Number(val);
      return Number.isFinite(n) && n > 0 && n <= 10_000_000;
    }, 'Enter a valid amount greater than 0'),
  category: z.string().trim().min(1, 'Select a category'),
  spentOn: z
    .string()
    .trim()
    .refine(
      (val) => /^\d{4}-\d{2}-\d{2}$/.test(val),
      'Use YYYY-MM-DD format (e.g. 2026-12-22)'
    ),
  paymentMethod: z.enum(['cash', 'card', 'bank_transfer', 'wallet', 'other']),
  notes: z.string().trim().max(1000, 'Notes are too long').optional().default(''),
  isRecurring: z.boolean().default(false),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
