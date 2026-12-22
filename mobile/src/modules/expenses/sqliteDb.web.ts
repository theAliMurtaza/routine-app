/**
 * Web platform stub for sqliteDb.
 * On Web, `SqliteExpenseRepository` uses `AsyncStorage`, so Metro never needs
 * to bundle `expo-sqlite`'s native WASM worker.
 */

export async function getExpenseDatabase(): Promise<never> {
  throw new Error('Native SQLite database is not used on web; AsyncStorage fallback is active.');
}

export function resetExpenseDatabaseHandle(): void {
  // No-op on web
}
