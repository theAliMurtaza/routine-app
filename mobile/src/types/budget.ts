export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type BudgetHealthStatus = 'healthy' | 'warning' | 'exceeded';

export interface BudgetItem {
  id: string;
  name: string;
  category: string;
  limitAmount: number;
  currency: string;
  period: BudgetPeriod;
  alertThresholdPct: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetWithUsage extends BudgetItem {
  spentAmount: number;
  remainingAmount: number;
  utilizationPct: number;
  status: BudgetHealthStatus;
  expenseSourceIsMock: boolean;
}

export interface SpendingAlert {
  budgetId: string;
  budgetName: string;
  category: string;
  severity: 'warning' | 'critical';
  limitAmount: number;
  spentAmount: number;
  utilizationPct: number;
  thresholdPct: number;
  currency: string;
  message: string;
}

export interface BudgetFormInput {
  name: string;
  category: string;
  limitAmount: string;
  period: BudgetPeriod;
  alertThresholdPct: string;
}
