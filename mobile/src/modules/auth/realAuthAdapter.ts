import { IAuthAdapter } from '@/modules/auth/contracts';
import { AuthSessionState, AuthUser } from '@/modules/auth/types';
import { useAuthStore } from '@/modules/auth/useAuthStore';
import { tokenStorage } from '@/modules/auth/tokenStorage';

export class RealAuthAdapter implements IAuthAdapter {
  getSession(): AuthSessionState {
    const state = useAuthStore.getState();
    return {
      isAuthenticated: state.isAuthenticated,
      isLoading: state.isLoading,
      user: state.user,
      isMockSession: state.isMockSession,
    };
  }

  async getAccessToken(): Promise<string | null> {
    return tokenStorage.getAccessToken();
  }

  getCurrentUser(): AuthUser | null {
    return useAuthStore.getState().user;
  }

  async signOut(): Promise<void> {
    await useAuthStore.getState().signOut();
  }
}
