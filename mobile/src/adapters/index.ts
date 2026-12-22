/**
 * Central Adapter Registry (Live Production Implementations).
 */

import { IAuthAdapter } from '@/modules/auth/contracts';
import { IExpenseReadAdapter } from '@/modules/expenses/contracts';
import { RealAuthAdapter } from '@/modules/auth/realAuthAdapter';
import { RealExpenseReadAdapter } from '@/modules/expenses/realExpenseAdapter';

export const authAdapter: IAuthAdapter = new RealAuthAdapter();
export const expenseAdapter: IExpenseReadAdapter = new RealExpenseReadAdapter();
