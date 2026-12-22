import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { IExpenseSqliteRepository } from '@/modules/expenses/contracts';
import {
  ExpenseQueryFilter,
  ExpenseRecord,
  ExpenseSyncStatus,
  PaymentMethod,
} from '@/modules/expenses/types';
import { getExpenseDatabase } from '@/modules/expenses/sqliteDb';

const WEB_EXPENSES_KEY = 'spendflow_web_expenses_v1';
const WEB_META_PREFIX = 'spendflow_web_meta_';

interface WebStoredExpense extends ExpenseRecord {
  isDeleted?: boolean;
}

interface SqliteExpenseRow {
  id: string;
  client_id: string;
  title: string;
  amount: number;
  currency: string;
  category: string;
  spent_on: string;
  payment_method: PaymentMethod;
  notes: string | null;
  receipt_url: string | null;
  is_recurring: number;
  is_deleted: number;
  sync_status: ExpenseSyncStatus;
  version: number;
  created_at: string;
  updated_at: string;
}

function rowToRecord(row: SqliteExpenseRow): ExpenseRecord {
  return {
    id: row.id,
    clientId: row.client_id,
    title: row.title,
    amount: Number(row.amount),
    currency: row.currency,
    category: row.category,
    spentOn: row.spent_on,
    paymentMethod: row.payment_method,
    notes: row.notes,
    receiptUrl: row.receipt_url,
    isRecurring: row.is_recurring === 1,
    syncStatus: row.sync_status,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function readWebExpenses(): Promise<WebStoredExpense[]> {
  const raw = await AsyncStorage.getItem(WEB_EXPENSES_KEY);
  return raw ? (JSON.parse(raw) as WebStoredExpense[]) : [];
}

async function writeWebExpenses(items: WebStoredExpense[]): Promise<void> {
  await AsyncStorage.setItem(WEB_EXPENSES_KEY, JSON.stringify(items));
}

function filterExpenseList(
  list: ExpenseRecord[],
  filter?: ExpenseQueryFilter
): ExpenseRecord[] {
  let items = [...list];
  if (!filter) return items;
  if (filter.startDate) items = items.filter((e) => e.spentOn >= filter.startDate!);
  if (filter.endDate) items = items.filter((e) => e.spentOn <= filter.endDate!);
  if (filter.category && filter.category !== 'All') {
    items = items.filter(
      (e) => e.category.toLowerCase() === filter.category!.toLowerCase()
    );
  }
  if (filter.paymentMethod) {
    items = items.filter((e) => e.paymentMethod === filter.paymentMethod);
  }
  if (filter.minAmount !== undefined) {
    items = items.filter((e) => e.amount >= filter.minAmount!);
  }
  if (filter.maxAmount !== undefined) {
    items = items.filter((e) => e.amount <= filter.maxAmount!);
  }
  if (filter.search?.trim()) {
    const q = filter.search.trim().toLowerCase();
    items = items.filter((e) =>
      `${e.title} ${e.category} ${e.notes ?? ''}`.toLowerCase().includes(q)
    );
  }
  return items;
}

export class SqliteExpenseRepository implements IExpenseSqliteRepository {
  async initializeSchema(): Promise<void> {
    if (Platform.OS === 'web') return;
    await getExpenseDatabase();
  }

  async findAll(filter?: ExpenseQueryFilter): Promise<ExpenseRecord[]> {
    if (Platform.OS === 'web') {
      const all = (await readWebExpenses()).filter((e) => !e.isDeleted);
      const filtered = filterExpenseList(all, filter);
      return filtered.sort(
        (a, b) =>
          b.spentOn.localeCompare(a.spentOn) || b.createdAt.localeCompare(a.createdAt)
      );
    }

    const db = await getExpenseDatabase();
    const clauses: string[] = ['is_deleted = 0'];
    const params: (string | number)[] = [];

    if (filter?.startDate) {
      clauses.push('spent_on >= ?');
      params.push(filter.startDate);
    }
    if (filter?.endDate) {
      clauses.push('spent_on <= ?');
      params.push(filter.endDate);
    }
    if (filter?.category && filter.category !== 'All') {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(filter.category);
    }
    if (filter?.paymentMethod) {
      clauses.push('payment_method = ?');
      params.push(filter.paymentMethod);
    }
    if (filter?.minAmount !== undefined) {
      clauses.push('amount >= ?');
      params.push(filter.minAmount);
    }
    if (filter?.maxAmount !== undefined) {
      clauses.push('amount <= ?');
      params.push(filter.maxAmount);
    }
    if (filter?.search?.trim()) {
      const pattern = `%${filter.search.trim().toLowerCase()}%`;
      clauses.push(
        "(LOWER(title) LIKE ? OR LOWER(category) LIKE ? OR LOWER(COALESCE(notes, '')) LIKE ?)"
      );
      params.push(pattern, pattern, pattern);
    }

    const sql = `SELECT * FROM expenses WHERE ${clauses.join(' AND ')} ORDER BY spent_on DESC, created_at DESC`;
    const rows = await db.getAllAsync<SqliteExpenseRow>(sql, params);
    return rows.map(rowToRecord);
  }

  async findById(id: string): Promise<ExpenseRecord | null> {
    if (Platform.OS === 'web') {
      const all = await readWebExpenses();
      return (
        all.find((e) => !e.isDeleted && (e.id === id || e.clientId === id)) ?? null
      );
    }

    const db = await getExpenseDatabase();
    const row = await db.getFirstAsync<SqliteExpenseRow>(
      'SELECT * FROM expenses WHERE (id = ? OR client_id = ?) AND is_deleted = 0 LIMIT 1',
      [id, id]
    );
    return row ? rowToRecord(row) : null;
  }

  async upsert(record: ExpenseRecord, isDeleted = false): Promise<void> {
    if (Platform.OS === 'web') {
      const all = await readWebExpenses();
      const clientId = record.clientId ?? record.id;
      const next: WebStoredExpense = { ...record, clientId, isDeleted };
      const idx = all.findIndex((e) => e.id === record.id || e.clientId === clientId);
      if (idx >= 0) {
        all[idx] = next;
      } else {
        all.unshift(next);
      }
      await writeWebExpenses(all);
      return;
    }

    const db = await getExpenseDatabase();
    const clientId = record.clientId ?? record.id;
    await db.runAsync(
      `INSERT INTO expenses (
        id, client_id, title, amount, currency, category, spent_on,
        payment_method, notes, receipt_url, is_recurring, is_deleted,
        sync_status, version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        client_id = excluded.client_id,
        title = excluded.title,
        amount = excluded.amount,
        currency = excluded.currency,
        category = excluded.category,
        spent_on = excluded.spent_on,
        payment_method = excluded.payment_method,
        notes = excluded.notes,
        receipt_url = excluded.receipt_url,
        is_recurring = excluded.is_recurring,
        is_deleted = excluded.is_deleted,
        sync_status = excluded.sync_status,
        version = excluded.version,
        updated_at = excluded.updated_at`,
      [
        record.id,
        clientId,
        record.title,
        record.amount,
        record.currency,
        record.category,
        record.spentOn,
        record.paymentMethod,
        record.notes ?? null,
        record.receiptUrl ?? null,
        record.isRecurring ? 1 : 0,
        isDeleted ? 1 : 0,
        record.syncStatus,
        record.version ?? 1,
        record.createdAt,
        record.updatedAt,
      ]
    );
  }

  async markDeleted(id: string): Promise<void> {
    if (Platform.OS === 'web') {
      const all = await readWebExpenses();
      const now = new Date().toISOString();
      await writeWebExpenses(
        all.map((e) =>
          e.id === id || e.clientId === id
            ? { ...e, isDeleted: true, syncStatus: 'pending_delete', updatedAt: now }
            : e
        )
      );
      return;
    }

    const db = await getExpenseDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      `UPDATE expenses
       SET is_deleted = 1, sync_status = 'pending_delete', updated_at = ?
       WHERE id = ? OR client_id = ?`,
      [now, id, id]
    );
  }

  async hardDelete(id: string): Promise<void> {
    if (Platform.OS === 'web') {
      const all = await readWebExpenses();
      await writeWebExpenses(all.filter((e) => e.id !== id && e.clientId !== id));
      return;
    }

    const db = await getExpenseDatabase();
    await db.runAsync('DELETE FROM expenses WHERE id = ? OR client_id = ?', [id, id]);
  }

  async getPendingSyncRecords(): Promise<ExpenseRecord[]> {
    if (Platform.OS === 'web') {
      const all = await readWebExpenses();
      return all.filter(
        (e) =>
          e.syncStatus === 'pending_create' ||
          e.syncStatus === 'pending_update' ||
          e.syncStatus === 'pending_delete'
      );
    }

    const db = await getExpenseDatabase();
    const rows = await db.getAllAsync<SqliteExpenseRow>(
      `SELECT * FROM expenses
       WHERE sync_status IN ('pending_create', 'pending_update', 'pending_delete')
       ORDER BY updated_at ASC`
    );
    return rows.map(rowToRecord);
  }

  async markSynced(clientId: string, serverId: string, version: number): Promise<void> {
    if (Platform.OS === 'web') {
      const all = await readWebExpenses();
      const next: WebStoredExpense[] = [];
      for (const item of all) {
        if (item.clientId === clientId || item.id === clientId) {
          if (item.isDeleted || item.syncStatus === 'pending_delete') {
            continue;
          }
          next.push({
            ...item,
            id: serverId,
            clientId,
            syncStatus: 'synced',
            version,
          });
        } else {
          next.push(item);
        }
      }
      await writeWebExpenses(next);
      return;
    }

    const db = await getExpenseDatabase();
    const existing = await db.getFirstAsync<SqliteExpenseRow>(
      'SELECT * FROM expenses WHERE client_id = ? OR id = ? LIMIT 1',
      [clientId, clientId]
    );
    if (!existing) return;

    if (existing.is_deleted === 1 || existing.sync_status === 'pending_delete') {
      await db.runAsync('DELETE FROM expenses WHERE client_id = ? OR id = ?', [
        clientId,
        existing.id,
      ]);
      return;
    }

    if (existing.id !== serverId) {
      await db.runAsync('DELETE FROM expenses WHERE id = ?', [existing.id]);
      await this.upsert(
        {
          ...rowToRecord(existing),
          id: serverId,
          clientId,
          syncStatus: 'synced',
          version,
        },
        false
      );
    } else {
      await db.runAsync(
        `UPDATE expenses SET sync_status = 'synced', version = ? WHERE id = ?`,
        [version, serverId]
      );
    }
  }

  async getMetadata(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(`${WEB_META_PREFIX}${key}`);
    }
    const db = await getExpenseDatabase();
    const row = await db.getFirstAsync<{ value: string | null }>(
      'SELECT value FROM sync_metadata WHERE key = ?',
      [key]
    );
    return row?.value ?? null;
  }

  async setMetadata(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(`${WEB_META_PREFIX}${key}`, value);
      return;
    }
    const db = await getExpenseDatabase();
    await db.runAsync(
      `INSERT INTO sync_metadata (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    );
  }
}

export const sqliteExpenseRepository = new SqliteExpenseRepository();
