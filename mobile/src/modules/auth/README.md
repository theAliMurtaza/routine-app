# Mobile Authentication Module (Reserved for Manual Implementation)

Do not rely on `MockAuthAdapter` in production. Implement:
- `SecureStoreTokenStorage` (`expo-secure-store`)
- `AuthService` (login, register, token refresh, logout)
- `RealAuthAdapter` (plug into `src/adapters/index.ts`)
- Protected route guard in `app/_layout.tsx`
- Functional `app/(auth)/login.tsx` and `app/(auth)/register.tsx` using React Hook Form + Zod

See root [IMPLEMENTATION_GUIDE.md](../../../../IMPLEMENTATION_GUIDE.md) for acceptance criteria and documentation links.
