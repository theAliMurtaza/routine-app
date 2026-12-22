import * as SQLite from 'expo-sqlite';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initialized = false;

export async function getExpenseDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('spendflow_expenses.db');
  }
  if (!initialized) {
    await dbInstance.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY NOT NULL,
        client_id TEXT NOT NULL,
        title TEXT NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'PKR',
        category TEXT NOT NULL,
        spent_on TEXT NOT NULL,
        payment_method TEXT NOT NULL DEFAULT 'card',
        notes TEXT,
        receipt_url TEXT,
        is_recurring INTEGER NOT NULL DEFAULT 0,
        is_deleted INTEGER NOT NULL DEFAULT 0,
        sync_status TEXT NOT NULL DEFAULT 'synced',
        version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_expenses_spent_on ON expenses (spent_on);
      CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses (category);
      CREATE INDEX IF NOT EXISTS idx_expenses_sync_status ON expenses (sync_status);

      CREATE TABLE IF NOT EXISTS sync_metadata (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT
      );
    `);
    initialized = true;
  }
  return dbInstance;
}

export function resetExpenseDatabaseHandle(): void {
  dbInstance = null;
  initialized = false;
}
