# SpendFlow – Expense Tracker & Task Reminder

A cross-platform mobile application built with **React Native (Expo, TypeScript, NativeWind, Expo Router)** and a **FastAPI + SQLAlchemy + PostgreSQL** backend.

## Architecture Overview

```text
Routine-app-native/
├── backend/                     # FastAPI + SQLAlchemy 2.0 + Alembic + PostgreSQL
│   ├── alembic/                 # Database migrations (agent-owned tables)
│   ├── app/
│   │   ├── adapters/            # MockAuth & MockExpense read adapters (swappable)
│   │   ├── api/v1/endpoints/    # Health, Tasks, Budgets, Preferences, Notifications, Analytics, Search
│   │   ├── core/                # Config, DB session, structured error envelopes, logging
│   │   ├── models/              # Task, Budget, UserPreference, DeviceToken, ScheduledReminder
│   │   ├── modules/             # RESERVED contracts & stubs for manual Auth & Expense modules
│   │   ├── schemas/             # Pydantic v2 request/response schemas
│   │   └── services/            # Business logic & FCM notification dispatcher
│   └── tests/                   # Pytest integration suite
├── mobile/                      # Expo Router + NativeWind + Zustand + TanStack Query + Gifted Charts
│   ├── app/
│   │   ├── (tabs)/              # Dashboard, Tasks, Budgets, Analytics, Settings
│   │   ├── (auth)/              # Non-functional UI design reference screens (manual module)
│   │   ├── expenses-reference.tsx  # Non-functional Expense blueprint screen (manual module)
│   │   └── search.tsx           # Global search modal
│   └── src/
│       ├── adapters/            # MockAuthAdapter & MockExpenseAdapter registry
│       ├── components/          # Reusable emerald UI kit, Gifted Charts, Task & Budget forms
│       ├── modules/             # RESERVED contracts, types, API specs & design references
│       ├── services/            # API client, Expo Notifications/FCM helper, QueryClient
│       ├── stores/              # Persisted Zustand stores (Preferences, Tasks, Budgets, Toast)
│       ├── theme/               # Light/Dark emerald design tokens
│       └── __tests__/           # Jest + React Native Testing Library suite
├── docker-compose.yml           # Local PostgreSQL 16 + FastAPI container stack
└── IMPLEMENTATION_GUIDE.md      # Roadmap & acceptance criteria for Auth & Expense modules
```

## Module Ownership Boundary

- **Implemented by AI Agent (Ready to Run & Test):**
  - Project architecture, emerald light/dark design system, reusable component library
  - Dashboard with expense analytics, budget utilization, spending alerts & task summary
  - Full Task Management CRUD (priorities, deadlines, filters, Zod validation, Expo Notification reminders)
  - Full Budget Management CRUD & live spending threshold alerts
  - Analytics & Global Search with interactive `react-native-gifted-charts`
  - Scheduled local reminders + remote FCM/Expo push notification infrastructure
  - Settings (Light/Dark/System theme, multi-currency formatter, notification preferences)
  - FastAPI backend, PostgreSQL/SQLAlchemy setup, Alembic migrations, global error envelopes, pytest & Jest suites, Android EAS build config
- **Reserved Exclusively for Manual Developer Implementation:**
  - **Authentication Module** (Registration/Login screens, User model, bcrypt, JWT access/refresh, SecureStore, protected routes)
  - **Expense Management Module** (Expense CRUD UI/API/model, Expo SQLite offline storage, TanStack Query optimistic updates, offline-to-online sync)
  - See [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) for full specifications, sequence, and acceptance criteria.

---

## Quick Start

### 1. Backend (FastAPI + PostgreSQL)

Option A — Run PostgreSQL + API via Docker Compose:
```bash
docker compose up --build
```

Option B — Run locally with Python venv:
```bash
cd backend
cp .env.example .env
# Ensure PostgreSQL is running (or set DATABASE_URL=sqlite:///./spendflow_dev.db for quick local testing)
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

Run backend tests:
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Mobile App (Expo + React Native)

```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```

Press `a` to open on Android Emulator or scan the QR code with Expo Go.
Note: The mobile app works out-of-the-box even if the backend isn't running yet, using local persisted stores and Mock Adapters (`MockAuthAdapter`, `MockExpenseAdapter`).

Run mobile typecheck & tests:
```bash
cd mobile
npm run typecheck
npm test
```

### 3. Android Builds (EAS)

Configured in `mobile/eas.json` and `mobile/app.config.ts`:
- `npm run android:build:dev` — Development client APK
- `npm run android:build:preview` — Internal preview APK
- `npm run android:build:prod` — Play Store production AAB

For production FCM push notifications on Android, download `google-services.json` from Firebase Console into `mobile/google-services.json` and uncomment `googleServicesFile` in `mobile/app.config.ts`.
