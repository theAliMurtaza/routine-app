import { create } from 'zustand';
import { AuthSessionState, AuthUser } from '@/modules/auth/types';
import { authService } from '@/modules/auth/authService';
import { tokenStorage } from '@/modules/auth/tokenStorage';

interface AuthStoreState extends AuthSessionState {
  hasHydrated: boolean;
  error: string | null;

  hydrateSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  refreshAccessToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  continueOfflineLocal: () => void;
  clearError: () => void;
}

const OFFLINE_LOCAL_USER: AuthUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'local@spendflow.app',
  fullName: 'SpendFlow Local User',
  avatarInitials: 'SF',
  isActive: true,
  createdAt: new Date().toISOString(),
};

let refreshPromise: Promise<string | null> | null = null;

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  isAuthenticated: false,
  isLoading: true,
  hasHydrated: false,
  user: null,
  isMockSession: false,
  error: null,

  hydrateSession: async () => {
    set({ isLoading: true, error: null });
    try {
      const [accessToken, savedUserJson] = await Promise.all([
        tokenStorage.getAccessToken(),
        tokenStorage.getUserJson(),
      ]);

      if (!accessToken) {
        set({
          isAuthenticated: false,
          user: null,
          isMockSession: false,
          isLoading: false,
          hasHydrated: true,
        });
        return;
      }

      const cachedUser: AuthUser | null = savedUserJson
        ? (JSON.parse(savedUserJson) as AuthUser)
        : null;

      // Optimistically restore cached user for offline support, then refresh profile if online
      if (cachedUser) {
        set({
          isAuthenticated: true,
          user: cachedUser,
          isMockSession: false,
          isLoading: false,
          hasHydrated: true,
        });
      }

      try {
        const freshUser = await authService.fetchCurrentUser();
        await tokenStorage.saveUserJson(JSON.stringify(freshUser));
        set({
          isAuthenticated: true,
          user: freshUser,
          isMockSession: false,
          isLoading: false,
          hasHydrated: true,
        });
      } catch {
        // Attempt silent token refresh if /me failed due to expired access token
        const refreshed = await get().refreshAccessToken();
        if (refreshed) {
          const freshUser = await authService.fetchCurrentUser().catch(() => cachedUser);
          if (freshUser) {
            await tokenStorage.saveUserJson(JSON.stringify(freshUser));
            set({
              isAuthenticated: true,
              user: freshUser,
              isMockSession: false,
              isLoading: false,
              hasHydrated: true,
            });
            return;
          }
        }
        if (!cachedUser) {
          await tokenStorage.clearTokens();
          set({
            isAuthenticated: false,
            user: null,
            isMockSession: false,
            isLoading: false,
            hasHydrated: true,
          });
        }
      }
    } catch {
      set({
        isAuthenticated: false,
        user: null,
        isMockSession: false,
        isLoading: false,
        hasHydrated: true,
      });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { user, tokens } = await authService.login({ email, password });
      await tokenStorage.saveTokens(tokens);
      await tokenStorage.saveUserJson(JSON.stringify(user));
      set({
        isAuthenticated: true,
        user,
        isMockSession: false,
        isLoading: false,
        hasHydrated: true,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  register: async (fullName, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { user, tokens } = await authService.register({
        full_name: fullName,
        email,
        password,
      });
      await tokenStorage.saveTokens(tokens);
      await tokenStorage.saveUserJson(JSON.stringify(user));
      set({
        isAuthenticated: true,
        user,
        isMockSession: false,
        isLoading: false,
        hasHydrated: true,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to create account.';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  refreshAccessToken: async () => {
    // Single-flight deduplication when multiple concurrent 401s occur
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      try {
        const refreshToken = await tokenStorage.getRefreshToken();
        if (!refreshToken) return null;
        const newTokens = await authService.refreshSession(refreshToken);
        await tokenStorage.saveTokens(newTokens);
        return newTokens.accessToken;
      } catch {
        await tokenStorage.clearTokens();
        set({
          isAuthenticated: false,
          user: null,
          isMockSession: false,
        });
        return null;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  signOut: async () => {
    set({ isLoading: true });
    await authService.logout();
    await tokenStorage.clearTokens();
    set({
      isAuthenticated: false,
      user: null,
      isMockSession: false,
      isLoading: false,
      error: null,
    });
  },

  continueOfflineLocal: () => {
    set({
      isAuthenticated: true,
      user: OFFLINE_LOCAL_USER,
      isMockSession: true,
      isLoading: false,
      hasHydrated: true,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));
