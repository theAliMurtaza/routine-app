/**
 * Authentication Domain Types (RESERVED FOR MANUAL IMPLEMENTATION).
 * Aligned with backend `app/modules/auth/schemas_contract.py`.
 */

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  avatarInitials: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'bearer';
  expiresInSeconds: number;
}

export interface AuthSessionState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  isMockSession: boolean;
}
