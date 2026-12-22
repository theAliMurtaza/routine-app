# Expense Management Module — UI Design Reference

This document specifies the visual layout and UX requirements for the manually implemented Expense Management screens so they blend naturally with SpendFlow's emerald aesthetic.

## Screens to Build
1. **Expense Feed (`app/expenses/index.tsx` or promoted to a bottom tab):**
   - Top summary strip: Month total spent, transaction count, and sync status pill (`Synced` emerald dot / `Pending Sync (N)` amber dot / `Offline` slate dot).
   - Search bar + horizontal category filter chips (`All`, `Food & Dining`, `Transport`, `Bills & Utilities`, `Shopping`, `Health`, `Entertainment`).
   - Date-grouped `SectionList` of expense rows with category icon tile, title, payment method badge, sync status indicator, and formatted currency amount.
   - Emerald Floating Action Button (`+`) bottom-right to open Add Expense modal.
2. **Add / Edit Expense Modal (`BottomSheetModal` + React Hook Form + Zod):**
   - Large numeric amount input with active currency prefix.
   - Title input, category pill picker, payment method selector (`Cash`, `Card`, `Bank`, `Wallet`), date field, recurring toggle, optional notes.
   - Optimistic save feedback via `useToastStore`.
3. **Expense Detail View:**
   - Full transaction metadata, sync version/status badge, Edit & Delete actions with confirmation dialog.

## Offline-First UX Rules
- Creating, editing, or deleting an expense while offline MUST update the UI immediately (optimistic update + SQLite write) and display a subtle "Pending sync" badge.
- Pull-to-refresh or connectivity restoration triggers `IExpenseSyncEngine.syncNow()`.
- After any expense mutation, invalidate Dashboard, Budget utilization, and Analytics queries.
