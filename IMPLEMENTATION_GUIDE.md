# SpendFlow — Manual Developer Implementation Guide

This guide defines the requirements, implementation order, integration swap points, acceptance criteria, and official documentation references for the **two modules reserved exclusively for manual implementation**:

1. **Authentication Module** (Backend + Mobile)
2. **Expense Management Module** (Backend + Mobile + Offline SQLite Sync)

> **Important:** Per project boundaries, this document intentionally omits complete code solutions. All contract files, empty interfaces, API DTO specifications, and UI design references have already been scaffolded so the rest of SpendFlow runs immediately via mock adapters.

---

## Architecture & Mock Adapter Swap Overview

SpendFlow isolates both reserved modules behind clean adapter interfaces so Dashboard, Tasks, Budgets, Spending Alerts, Analytics, Notifications, Search, and Settings remain functional while you build:

| Layer | Contract / Interface | Active Mock Adapter | Integration Swap Point |
| --- | --- | --- | --- |
| Backend Auth | `backend/app/modules/auth/contracts.py` | `backend/app/adapters/auth_adapter.py` (`AUTH_MOCK_MODE=true`) | Replace `get_current_user` JWT verification block & set `AUTH_MOCK_MODE=false` |
| Backend Expenses | `backend/app/adapters/expense_adapter.py` (`IExpenseReadAdapter`) | `MockExpenseReadAdapter` (`EXPENSE_MOCK_MODE=true`) | Implement `SqlAlchemyExpenseReadAdapter`, return from `get_expense_read_adapter()`, set `EXPENSE_MOCK_MODE=false` |
| Mobile Auth | `mobile/src/modules/auth/contracts.ts` (`IAuthAdapter`) | `mobile/src/adapters/mock/mockAuthAdapter.ts` | Swap `authAdapter` export in `mobile/src/adapters/index.ts` |
| Mobile Expenses | `mobile/src/modules/expenses/contracts.ts` (`IExpenseReadAdapter`) | `mobile/src/adapters/mock/mockExpenseAdapter.ts` | Swap `expenseAdapter` export in `mobile/src/adapters/index.ts` |

---

## Module 1: Authentication Module

### 1.1 Functional & Security Requirements

#### Backend (`backend/app/modules/auth/`)
- **User Database Model** (`model_stub.py` → create `models.py`):
  - Store unique lowercase email, full name, bcrypt password hash, active/verified flags, timestamps, and optional `last_login_at`.
  - Optionally add a `refresh_tokens` table (storing hashed token / `jti`, expiration, revocation flag) to support refresh token rotation and server-side logout.
  - Create an Alembic migration adding `users` (and updating `tasks`, `budgets`, `user_preferences`, `device_tokens`, `scheduled_reminders` with `ForeignKey("users.id", ondelete="CASCADE")`).
- **Password Hashing (`IPasswordHasher`)**:
  - Use `bcrypt` with an appropriate work factor (cost >= 12) and constant-time comparison. Never store or log plaintext passwords.
- **JWT Access & Refresh Tokens (`ITokenService`)**:
  - Sign tokens with `HS256` (or `RS256`) using a 256-bit secret loaded from environment variables (`JWT_SECRET_KEY`).
  - Short-lived access tokens (e.g., 15–30 minutes) carrying `sub`, `email`, `token_type="access"`, `iat`, `exp`.
  - Longer-lived refresh tokens (e.g., 7–14 days) carrying `sub`, `token_type="refresh"`, `jti`, `iat`, `exp`.
  - Reject access tokens at `/refresh` and reject refresh tokens on protected API routes.
- **Authentication Endpoints (`router_stub.py` → create `router.py`)**:
  - `POST /api/v1/auth/register` — Validate email/password strength, reject duplicates with `409 Conflict`, create user, return `AuthTokenPairContract`.
  - `POST /api/v1/auth/login` — Verify credentials, return generic `401 Unauthorized` message on failure (do not leak whether email exists), return `AuthTokenPairContract`.
  - `POST /api/v1/auth/refresh` — Validate & rotate refresh token, issue fresh token pair.
  - `POST /api/v1/auth/logout` — Revoke/invalidate refresh token.
  - `GET /api/v1/auth/me` — Return authenticated `UserProfileContract`.
- **Route Protection Dependency**:
  - Wire `backend/app/adapters/auth_adapter.py::get_current_user` to parse `Authorization: Bearer <token>`, verify signature/expiry/type, load active user, and raise `UnauthorizedError` on failure.

#### Mobile (`mobile/src/modules/auth/` & `mobile/app/(auth)/`)
- **Secure Token Storage (`ITokenStorage`)**:
  - Implement using `expo-secure-store` (Android Keystore / iOS Keychain) — never store JWTs in `AsyncStorage`.
- **Auth State & Token Refresh**:
  - Hydrate session on app startup from SecureStore.
  - Handle `401` responses in `mobile/src/services/apiClient.ts` by attempting a single-flight `/auth/refresh` call; if refresh fails, clear stored tokens and redirect to Login.
- **Registration & Login Screens**:
  - Replace the static design references in `mobile/app/(auth)/login.tsx` and `mobile/app/(auth)/register.tsx` following `mobile/src/modules/auth/design-reference.md`.
  - Validate forms using **React Hook Form + Zod** (email format, strong password rules, confirm password match).
  - Show inline field errors, disabled loading states, and friendly server error banners.
- **Protected Routes (`IRouteGuard`)**:
  - Add route guard logic in `mobile/app/_layout.tsx` (and `mobile/app/index.tsx`) so unauthenticated users are redirected to `/(auth)/login` and authenticated users visiting `/(auth)/*` are redirected to `/(tabs)`.
  - Add a working Sign Out button in `mobile/app/(tabs)/settings.tsx`.

### 1.2 Recommended Implementation Sequence (Module 1)

1. Install backend auth libraries (`bcrypt`, `PyJWT`, `email-validator`) into `backend/.venv` and update `backend/requirements.txt`.
2. Implement `User` (and optional `RefreshToken`) SQLAlchemy model, register in `alembic/env.py`, and generate/run the Alembic migration.
3. Implement `IPasswordHasher`, `ITokenService`, `IUserRepository`, and `IAuthService`.
4. Implement `/api/v1/auth/*` router and mount it in `backend/app/api/v1/router.py`.
5. Update `backend/app/adapters/auth_adapter.py` and write backend pytest tests covering register, duplicate email, login, invalid password, refresh rotation, logout, and expired/tampered tokens.
6. Implement mobile `SecureStoreTokenStorage`, `AuthService`, and `RealAuthAdapter`.
7. Add automatic token refresh handling to `mobile/src/services/apiClient.ts`.
8. Build functional Login & Register screens and wire the `IRouteGuard` hook in `mobile/app/_layout.tsx`.
9. Swap `authAdapter` in `mobile/src/adapters/index.ts`, set `AUTH_MOCK_MODE=false`, and verify end-to-end flows.

### 1.3 Acceptance Criteria (Module 1)

- [ ] New users can register with valid credentials and receive JWT access + refresh tokens.
- [ ] Duplicate email registration returns `409 Conflict` using the structured `ErrorEnvelope`.
- [ ] Passwords are stored exclusively as salted bcrypt hashes; plaintext never appears in DB or logs.
- [ ] Protected backend endpoints (`/tasks`, `/budgets`, `/preferences`, `/notifications`, `/analytics`, `/search`) return `401 Unauthorized` when called without a valid access token while `AUTH_MOCK_MODE=false`.
- [ ] Expired access tokens automatically trigger silent refresh on the mobile client; revoked/expired refresh tokens sign the user out cleanly.
- [ ] Closing and reopening the mobile app restores the authenticated session from `expo-secure-store`.
- [ ] Unauthenticated users cannot access `/(tabs)` routes directly and are redirected to `/(auth)/login`.
- [ ] Backend unit/integration tests and mobile validation/storage tests pass.

---

## Module 2: Expense Management Module

### 2.1 Functional & Architectural Requirements

#### Backend (`backend/app/modules/expenses/`)
- **Expense Database Model** (`model_stub.py` → create `models.py`):
  - Columns: `id`, `client_id` (unique per user for idempotent offline sync), `user_id` (FK to `users.id`), `title`, `amount` (`Numeric(12, 2)`, positive check constraint), `currency`, `category`, `spent_on` (`Date`), `payment_method`, `notes`, `receipt_url`, `is_recurring`, `is_deleted` (soft delete for sync tombstones), `deleted_at`, `version` (monotonic integer for optimistic concurrency), `created_at`, `updated_at`.
  - Composite indexes on `(user_id, spent_on)`, `(user_id, category)`, and `(user_id, updated_at)`.
  - Generate and verify a new Alembic migration.
- **Expense REST API Endpoints (`router_stub.py` → create `router.py`)**:
  - `GET /api/v1/expenses` — Paginated list with filters (`start_date`, `end_date`, `category`, `payment_method`, `min_amount`, `max_amount`, `search`). Excludes soft-deleted items.
  - `POST /api/v1/expenses` — Create expense (idempotent on `client_id` if retried from offline queue).
  - `GET /api/v1/expenses/{id}` — Retrieve single user-scoped expense (`404` if missing or owned by another user).
  - `PATCH /api/v1/expenses/{id}` — Partial update, increment `version`.
  - `DELETE /api/v1/expenses/{id}` — Soft delete (`is_deleted = True`, set `deleted_at`, increment `version`).
  - `POST /api/v1/expenses/sync` — Batch sync endpoint accepting `last_synced_at` + pending client mutations (`create`/`update`/`delete`), resolving conflicts via version/timestamp strategy (e.g., last-write-wins or conflict report), and returning delta `server_changes` since `last_synced_at` along with `server_time`.
- **Live Adapter Integration**:
  - Implement `SqlAlchemyExpenseReadAdapter(IExpenseReadAdapter)` in `backend/app/adapters/expense_adapter.py` so Budgets, Spending Alerts, Dashboard, Analytics, and Global Search immediately compute real totals from PostgreSQL.
  - Optionally trigger `NotificationService` when a newly created expense causes a budget to cross its `alert_threshold_pct` or `100%`.

#### Mobile (`mobile/src/modules/expenses/` & Expense Screens)
- **Local SQLite Persistence (`IExpenseSqliteRepository`)**:
  - Initialize an `expo-sqlite` database with an `expenses` table and a `sync_metadata` table (storing `last_synced_at`).
  - Support indexed local queries by date range, category, and search string so the UI renders instantaneously even in airplane mode.
  - Track per-row `sync_status` (`synced`, `pending_create`, `pending_update`, `pending_delete`, `conflict`) and `client_id`.
- **TanStack Query Integration & Optimistic Updates (`IExpenseQueryHooks`)**:
  - Read expense lists & detail views through TanStack Query backed by SQLite + API hydration.
  - On Create/Update/Delete mutations:
    1. Write optimistically to SQLite (`pending_*`) and update TanStack Query cache via `onMutate` (cancelling outgoing refetches and snapshotting previous cache).
    2. Roll back cache on unexpected failure via `onError`.
    3. Trigger background API call or sync engine, and invalidate dependent query keys (`expenses`, `dashboard`, `budgets`, `analytics`) via `onSettled`.
- **Offline-to-Online Synchronization Engine (`IExpenseSyncEngine`)**:
  - Queue mutations locally when offline.
  - On app foreground, pull-to-refresh, manual "Sync Now", or network reconnection, send pending changes to `POST /api/v1/expenses/sync`.
  - Apply returned `server_changes` (including soft-delete tombstones) into SQLite inside a transaction, update `last_synced_at`, and clear `pending_*` flags.
  - Ensure retries are idempotent via `client_id` so duplicate expenses are never created on flaky networks.
- **Expense UI Screens**:
  - Follow `mobile/src/modules/expenses/design-reference.md` and replace `mobile/app/expenses-reference.tsx` (and optionally promote Expenses to a primary bottom tab in `mobile/app/(tabs)/_layout.tsx`).
  - Build Add/Edit Expense form with **React Hook Form + Zod** (positive numeric amount, category picker, payment method, date, recurring flag, notes).
  - Display clear sync status badges (`Synced`, `Pending Sync`, `Offline`) and delete confirmation dialogs.
- **Swap Live Adapter**:
  - Implement `RealExpenseReadAdapter` backed by your SQLite/Query layer and replace `MockExpenseAdapter` in `mobile/src/adapters/index.ts`.

### 2.2 Recommended Implementation Sequence (Module 2)

1. Implement backend `Expense` SQLAlchemy model and run a new Alembic migration.
2. Implement backend Expense repository, service, and CRUD endpoints; mount router in `backend/app/api/v1/router.py`.
3. Implement backend `/api/v1/expenses/sync` batch endpoint with idempotency (`client_id`) and soft-delete tombstones.
4. Implement `SqlAlchemyExpenseReadAdapter` and switch `EXPENSE_MOCK_MODE=false`; verify Budgets, Alerts, and Analytics tests with real DB rows.
5. Implement mobile `SqliteExpenseRepository` using `expo-sqlite` and write unit tests for local CRUD and pending-queue queries.
6. Implement `ExpenseSyncEngine` (push pending changes, apply server deltas, handle conflicts/retries).
7. Implement TanStack Query hooks (`useExpensesQuery`, `useCreateExpenseMutation`, `useUpdateExpenseMutation`, `useDeleteExpenseMutation`) with optimistic updates and cache rollback.
8. Build the Expense Feed, Add/Edit Sheet, and Detail screens using the existing `src/components/ui/` design kit.
9. Wire `RealExpenseReadAdapter` in `mobile/src/adapters/index.ts` and verify Dashboard charts, Budget utilization bars, Spending Alerts, and Global Search reflect newly added/edited/deleted expenses immediately.

### 2.3 Acceptance Criteria (Module 2)

- [ ] Users can add, view, edit, filter, search, and delete expenses with Zod form validation.
- [ ] All expense mutations succeed instantaneously while offline, persist across app restarts via `expo-sqlite`, and display a pending-sync indicator.
- [ ] Returning online syncs all pending creates, updates, and soft deletes to PostgreSQL without duplicating records on retry.
- [ ] TanStack Query optimistic updates reflect changes immediately in the UI and roll back gracefully on unrecoverable errors.
- [ ] Changes made on another device (or directly via API) appear locally after sync, including soft-deleted items.
- [ ] Dashboard spending charts, Budget utilization bars, Spending Alerts, Analytics, and Global Search automatically reflect live expense data with `EXPENSE_MOCK_MODE=false`.
- [ ] Backend pytest suite covers Expense CRUD, user isolation, filtering, sync idempotency, and conflict handling.

---

## Official Documentation Links

### Backend (FastAPI, SQLAlchemy, PostgreSQL, Security)
- FastAPI Security & OAuth2 / JWT Guide: https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/
- SQLAlchemy 2.0 ORM Quickstart & Relationships: https://docs.sqlalchemy.org/en/20/orm/quickstart.html
- Alembic Migration Tutorial & Autogenerate: https://alembic.sqlalchemy.org/en/latest/tutorial.html
- PyJWT Documentation: https://pyjwt.readthedocs.io/en/stable/
- bcrypt Python Library: https://github.com/pyca/bcrypt/
- PostgreSQL Numeric & Indexing Docs: https://www.postgresql.org/docs/current/datatype-numeric.html

### Mobile (Expo, SQLite, SecureStore, TanStack Query, Forms)
- Expo SecureStore Documentation: https://docs.expo.dev/versions/latest/sdk/securestore/
- Expo Router Authentication & Protected Routes: https://docs.expo.dev/router/reference/authentication/
- Expo SQLite Documentation: https://docs.expo.dev/versions/latest/sdk/sqlite/
- TanStack Query v5 Optimistic Updates: https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates
- React Hook Form + Zod Resolver: https://react-hook-form.com/get-started#SchemaValidation
- Zod Documentation: https://zod.dev/
- Expo Notifications & FCM Setup: https://docs.expo.dev/push-notifications/fcm-credentials/
- EAS Build for Android (APK & AAB): https://docs.expo.dev/build/setup/
