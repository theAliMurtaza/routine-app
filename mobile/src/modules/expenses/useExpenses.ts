import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreateExpenseDto, UpdateExpenseDto } from '@/modules/expenses/api-contract';
import { ExpenseQueryFilter, ExpenseRecord } from '@/modules/expenses/types';
import { sqliteExpenseRepository } from '@/modules/expenses/sqliteRepository';
import { expenseSyncEngine } from '@/modules/expenses/syncEngine';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';

export const EXPENSE_QUERY_KEYS = {
  all: ['expenses'] as const,
  list: (filter?: ExpenseQueryFilter) => ['expenses', 'list', filter ?? {}] as const,
};

function generateClientId(): string {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useExpensesQuery(filter?: ExpenseQueryFilter) {
  return useQuery<ExpenseRecord[]>({
    queryKey: EXPENSE_QUERY_KEYS.list(filter),
    queryFn: async () => {
      await sqliteExpenseRepository.initializeSchema();
      const rows = await sqliteExpenseRepository.findAll(filter);
      if (!filter || Object.keys(filter).length === 0) {
        useExpenseCacheStore.getState().setExpenses(rows);
      }
      return rows;
    },
  });
}

export function useCreateExpenseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateExpenseDto): Promise<ExpenseRecord> => {
      const now = new Date().toISOString();
      const clientId = input.client_id ?? generateClientId();
      const record: ExpenseRecord = {
        id: clientId,
        clientId,
        title: input.title.trim(),
        amount: Number(input.amount),
        currency: input.currency,
        category: input.category,
        spentOn: input.spent_on,
        paymentMethod: input.payment_method,
        notes: input.notes ?? null,
        receiptUrl: input.receipt_url ?? null,
        isRecurring: Boolean(input.is_recurring),
        syncStatus: 'pending_create',
        version: 1,
        createdAt: now,
        updatedAt: now,
      };

      // 1. Write immediately to local Expo SQLite for offline durability
      await sqliteExpenseRepository.upsert(record, false);
      useExpenseCacheStore.getState().upsertInCache(record);

      // 2. Attempt background sync with FastAPI; gracefully remain pending_create if offline
      try {
        await expenseSyncEngine.syncNow();
        const synced = await sqliteExpenseRepository.findById(clientId);
        if (synced) return synced;
      } catch {
        const pendingCount = await expenseSyncEngine.getPendingCount().catch(() => 1);
        useExpenseCacheStore.getState().setSyncState({ pendingCount });
      }
      return record;
    },

    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
      const previousQueries = queryClient.getQueriesData<ExpenseRecord[]>({
        queryKey: EXPENSE_QUERY_KEYS.all,
      });

      const now = new Date().toISOString();
      const optimistic: ExpenseRecord = {
        id: input.client_id ?? `optimistic-${Date.now()}`,
        clientId: input.client_id,
        title: input.title.trim(),
        amount: Number(input.amount),
        currency: input.currency,
        category: input.category,
        spentOn: input.spent_on,
        paymentMethod: input.payment_method,
        notes: input.notes ?? null,
        isRecurring: Boolean(input.is_recurring),
        syncStatus: 'pending_create',
        version: 1,
        createdAt: now,
        updatedAt: now,
      };

      queryClient.setQueriesData<ExpenseRecord[]>(
        { queryKey: EXPENSE_QUERY_KEYS.all },
        (old) => (old ? [optimistic, ...old] : [optimistic])
      );

      return { previousQueries };
    },

    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },

    onSettled: async () => {
      await useExpenseCacheStore.getState().hydrateFromSqlite();
      await queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
    },
  });
}

export function useUpdateExpenseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: UpdateExpenseDto;
    }): Promise<ExpenseRecord> => {
      const existing = await sqliteExpenseRepository.findById(id);
      if (!existing) {
        throw new Error('Expense not found in local database.');
      }

      const updated: ExpenseRecord = {
        ...existing,
        title: input.title !== undefined ? input.title.trim() : existing.title,
        amount: input.amount !== undefined ? Number(input.amount) : existing.amount,
        currency: input.currency ?? existing.currency,
        category: input.category ?? existing.category,
        spentOn: input.spent_on ?? existing.spentOn,
        paymentMethod: input.payment_method ?? existing.paymentMethod,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        isRecurring:
          input.is_recurring !== undefined ? input.is_recurring : existing.isRecurring,
        syncStatus:
          existing.syncStatus === 'pending_create' ? 'pending_create' : 'pending_update',
        version: (existing.version ?? 1) + 1,
        updatedAt: new Date().toISOString(),
      };

      await sqliteExpenseRepository.upsert(updated, false);
      useExpenseCacheStore.getState().upsertInCache(updated);

      try {
        await expenseSyncEngine.syncNow();
        const fresh = await sqliteExpenseRepository.findById(updated.id);
        if (fresh) return fresh;
      } catch {
        const pendingCount = await expenseSyncEngine.getPendingCount().catch(() => 1);
        useExpenseCacheStore.getState().setSyncState({ pendingCount });
      }
      return updated;
    },

    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
      const previousQueries = queryClient.getQueriesData<ExpenseRecord[]>({
        queryKey: EXPENSE_QUERY_KEYS.all,
      });

      queryClient.setQueriesData<ExpenseRecord[]>(
        { queryKey: EXPENSE_QUERY_KEYS.all },
        (old) =>
          old?.map((item) =>
            item.id === id
              ? {
                  ...item,
                  title: input.title ?? item.title,
                  amount: input.amount !== undefined ? Number(input.amount) : item.amount,
                  category: input.category ?? item.category,
                  spentOn: input.spent_on ?? item.spentOn,
                  paymentMethod: input.payment_method ?? item.paymentMethod,
                  notes: input.notes !== undefined ? input.notes : item.notes,
                  isRecurring:
                    input.is_recurring !== undefined
                      ? input.is_recurring
                      : item.isRecurring,
                  syncStatus:
                    item.syncStatus === 'pending_create'
                      ? 'pending_create'
                      : 'pending_update',
                }
              : item
          ) ?? []
      );

      return { previousQueries };
    },

    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },

    onSettled: async () => {
      await useExpenseCacheStore.getState().hydrateFromSqlite();
      await queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
    },
  });
}

export function useDeleteExpenseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await sqliteExpenseRepository.markDeleted(id);
      useExpenseCacheStore.getState().removeFromCache(id);

      try {
        await expenseSyncEngine.syncNow();
      } catch {
        const pendingCount = await expenseSyncEngine.getPendingCount().catch(() => 1);
        useExpenseCacheStore.getState().setSyncState({ pendingCount });
      }
    },

    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
      const previousQueries = queryClient.getQueriesData<ExpenseRecord[]>({
        queryKey: EXPENSE_QUERY_KEYS.all,
      });

      queryClient.setQueriesData<ExpenseRecord[]>(
        { queryKey: EXPENSE_QUERY_KEYS.all },
        (old) => old?.filter((item) => item.id !== id) ?? []
      );

      return { previousQueries };
    },

    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },

    onSettled: async () => {
      await useExpenseCacheStore.getState().hydrateFromSqlite();
      await queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
    },
  });
}

export function useSyncExpensesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => expenseSyncEngine.syncNow(),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
    },
  });
}
