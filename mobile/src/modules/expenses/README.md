# Mobile Expense Management Module (Reserved for Manual Implementation)

Do not rely on `MockExpenseAdapter` in production. Implement:
- `SqliteExpenseRepository` (`expo-sqlite`)
- `ExpenseSyncEngine` (delta push/pull & conflict handling)
- TanStack Query hooks with optimistic updates
- Functional Expense List, Add/Edit Form (React Hook Form + Zod), and Detail screens
- `RealExpenseReadAdapter` wired into `src/adapters/index.ts`

See root [IMPLEMENTATION_GUIDE.md](../../../../IMPLEMENTATION_GUIDE.md) for acceptance criteria and documentation links.
