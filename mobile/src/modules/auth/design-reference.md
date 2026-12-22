# Authentication Module — UI Design Reference

This document describes the visual specification for the manually implemented **Login** (`app/(auth)/login.tsx`) and **Register** (`app/(auth)/register.tsx`) screens so they match the SpendFlow design system seamlessly.

## Visual Language
- **Hero Header:** Deep emerald gradient (`#064E3B` → `#059669`) or crisp minimal surface with circular emerald emblem (`Wallet` + `Sparkles` icon).
- **Typography:** Bold 28px screen title (`Welcome back` / `Create account`), 14px muted subtitle.
- **Form Card:** `AppCard` with `borderRadius: 24`, 20px inner padding, subtle 1px border (`colors.border`).
- **Inputs:** Reusable `AppInput` with leading icons (`Mail`, `Lock`, `User`), password visibility toggle eye button, inline Zod validation errors in `#EF4444` (light) / `#F87171` (dark).
- **Primary CTA:** Full-width `AppButton` (`variant="primary"`, emerald `#10B981`, loading spinner state, haptic feedback).
- **Secondary Navigation:** Text link footer switching between Login and Register.

## Required States
1. Idle & focused field highlighting (emerald border focus ring).
2. Inline client-side Zod validation errors (email format, password strength, confirm password match).
3. Submitting loading state disabling double-taps.
4. Server error banner (`401 Invalid credentials`, `409 Email already exists`, network offline).
5. Automatic redirect into `/(tabs)` after saving tokens in `expo-secure-store`.
