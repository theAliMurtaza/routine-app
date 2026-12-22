/**
 * Mock Authentication Adapter.
 *
 * Allows Dashboard, Tasks, Budgets, Analytics, Notifications, and Settings
 * to run and be tested independently while the Authentication Module is
 * reserved for manual developer implementation.
 */

import { IAuthAdapter } from '@/modules/auth/contracts';
import { AuthSessionState, AuthUser } from '@/modules/auth/types';

const MOCK_USER: AuthUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'alex.morgan@spendflow.app',
  fullName: 'Alex Morgan',
  avatarInitials: 'AM',
  isActive: true,
  createdAt: '2026-01-15T09:00:00.000Z',
};

export class MockAuthAdapter implements IAuthAdapter {
  getSession(): AuthSessionState {
    return {
      isAuthenticated: true,
      isLoading: false,
      user: MOCK_USER,
      isMockSession: true,
    };
  }

  async getAccessToken(): Promise<string | null> {
    // Backend accepts mock requests automatically when AUTH_MOCK_MODE=true
    return 'mock-dev-access-token';
  }

  getCurrentUser(): AuthUser | null {
    return MOCK_USER;
  }

  async signOut(): Promise<void> {
    // No-op in mock mode — see IMPLEMENTATION_GUIDE.md to wire real sign-out
  }
}
