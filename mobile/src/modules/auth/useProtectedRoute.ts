import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { IRouteGuard } from '@/modules/auth/contracts';
import { AuthSessionState } from '@/modules/auth/types';
import { useAuthStore } from '@/modules/auth/useAuthStore';

export const routeGuard: IRouteGuard = {
  canAccessRoute(pathname: string, session: AuthSessionState): boolean {
    const inAuthGroup = pathname.startsWith('/(auth)') || pathname.startsWith('/login') || pathname.startsWith('/register');
    if (!session.isAuthenticated) {
      return inAuthGroup;
    }
    return !inAuthGroup;
  },

  getRedirectTarget(pathname: string, session: AuthSessionState): string | null {
    if (session.isLoading) return null;
    const inAuthGroup = pathname.startsWith('/(auth)') || pathname.startsWith('/login') || pathname.startsWith('/register');
    if (!session.isAuthenticated && !inAuthGroup) {
      return '/(auth)/login';
    }
    if (session.isAuthenticated && inAuthGroup) {
      return '/(tabs)';
    }
    return null;
  },
};

export function useProtectedRoute(): void {
  const router = useRouter();
  const segments = useSegments();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  useEffect(() => {
    if (!hasHydrated || isLoading) return;

    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, hasHydrated, segments, router]);
}
