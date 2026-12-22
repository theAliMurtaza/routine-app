/**
 * Empty Interfaces for the Authentication Module (RESERVED FOR MANUAL IMPLEMENTATION).
 *
 * TODO(manual-auth):
 * 1. Implement `SecureStoreTokenStorage` conforming to `ITokenStorage` using `expo-secure-store`.
 * 2. Implement `AuthService` conforming to `IAuthService` calling `AUTH_API_ENDPOINTS`.
 * 3. Implement `RealAuthAdapter` conforming to `IAuthAdapter` and swap it in `src/adapters/index.ts`.
 * 4. Implement `useProtectedRoute` conforming to `IRouteGuard` in `app/_layout.tsx`.
 */

import { AuthSessionState, AuthTokenPair, AuthUser } from './types';
import { LoginRequestDto, RegisterRequestDto } from './api-contract';

export interface ITokenStorage {
  saveTokens(tokens: AuthTokenPair): Promise<void>;
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  clearTokens(): Promise<void>;
}

export interface IAuthService {
  register(payload: RegisterRequestDto): Promise<{ user: AuthUser; tokens: AuthTokenPair }>;
  login(payload: LoginRequestDto): Promise<{ user: AuthUser; tokens: AuthTokenPair }>;
  refreshSession(refreshToken: string): Promise<AuthTokenPair>;
  logout(): Promise<void>;
  fetchCurrentUser(): Promise<AuthUser>;
}

export interface IAuthAdapter {
  getSession(): AuthSessionState;
  getAccessToken(): Promise<string | null>;
  getCurrentUser(): AuthUser | null;
  signOut(): Promise<void>;
}

export interface IRouteGuard {
  canAccessRoute(pathname: string, session: AuthSessionState): boolean;
  getRedirectTarget(pathname: string, session: AuthSessionState): string | null;
}
