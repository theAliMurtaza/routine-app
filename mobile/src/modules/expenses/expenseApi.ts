import { apiRequest } from '@/services/apiClient';
import {
  CreateExpenseDto,
  EXPENSE_API_ENDPOINTS,
  ExpenseSyncBatchRequestDto,
  UpdateExpenseDto,
} from '@/modules/expenses/api-contract';
import { ExpenseRecord, PaymentMethod } from '@/modules/expenses/types';

export interface ServerExpenseDto {
  id: string;
  client_id?: string | null;
  user_id: string;
  title: string;
  amount: string | number;
  currency: string;
  category: string;
  spent_on: string;
  payment_method: PaymentMethod;
  notes?: string | null;
  receipt_url?: string | null;
  is_recurring: boolean;
  is_deleted: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface ServerSyncBatchResponseDto {
  server_time: string;
  applied_ids: string[];
  id_mappings: Record<string, string>;
  conflicts: Array<{
    client_id: string;
    reason: string;
    server_record?: ServerExpenseDto | null;
  }>;
  server_changes: ServerExpenseDto[];
}

export function mapServerExpenseDto(dto: ServerExpenseDto): ExpenseRecord {
  return {
    id: dto.id,
    clientId: dto.client_id ?? dto.id,
    title: dto.title,
    amount: Number(dto.amount),
    currency: dto.currency,
    category: dto.category,
    spentOn: dto.spent_on,
    paymentMethod: dto.payment_method,
    notes: dto.notes ?? null,
    receiptUrl: dto.receipt_url ?? null,
    isRecurring: dto.is_recurring,
    syncStatus: 'synced',
    version: dto.version,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export const expenseApi = {
  async list(): Promise<ExpenseRecord[]> {
    const resp = await apiRequest<{ items: ServerExpenseDto[] }>(
      `${EXPENSE_API_ENDPOINTS.LIST_CREATE}?limit=200`
    );
    return (resp?.items ?? []).map(mapServerExpenseDto);
  },

  async create(payload: CreateExpenseDto): Promise<ExpenseRecord> {
    const dto = await apiRequest<ServerExpenseDto>(EXPENSE_API_ENDPOINTS.LIST_CREATE, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapServerExpenseDto(dto);
  },

  async update(id: string, payload: UpdateExpenseDto): Promise<ExpenseRecord> {
    const dto = await apiRequest<ServerExpenseDto>(EXPENSE_API_ENDPOINTS.DETAIL(id), {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return mapServerExpenseDto(dto);
  },

  async remove(id: string): Promise<void> {
    await apiRequest(EXPENSE_API_ENDPOINTS.DETAIL(id), { method: 'DELETE' });
  },

  async syncBatch(
    batch: ExpenseSyncBatchRequestDto
  ): Promise<ServerSyncBatchResponseDto> {
    return apiRequest<ServerSyncBatchResponseDto>(EXPENSE_API_ENDPOINTS.SYNC_BATCH, {
      method: 'POST',
      body: JSON.stringify(batch),
    });
  },
};
