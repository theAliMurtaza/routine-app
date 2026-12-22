import '../global.css';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ToastHost } from '@/components/ui/ToastHost';
import { queryClient } from '@/services/queryClient';
import {
  configureNotificationHandler,
  registerForPushNotificationsAsync,
} from '@/services/notificationService';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useTaskStore } from '@/stores/useTaskStore';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { useAuthStore } from '@/modules/auth/useAuthStore';
import { useProtectedRoute } from '@/modules/auth/useProtectedRoute';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { expenseSyncEngine } from '@/modules/expenses/syncEngine';

configureNotificationHandler();

function AppShell() {
  const { isDark, colors } = useAppTheme();
  const setPushState = usePreferencesStore((s) => s.setPushState);
  const fetchTasksFromServer = useTaskStore((s) => s.fetchTasksFromServer);
  const fetchBudgetsFromServer = useBudgetStore((s) => s.fetchBudgetsFromServer);

  const hydrateSession = useAuthStore((s) => s.hydrateSession);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isMockSession = useAuthStore((s) => s.isMockSession);
  const hydrateExpenses = useExpenseCacheStore((s) => s.hydrateFromSqlite);

  // Enforce protected routes once auth state hydrates from SecureStore
  useProtectedRoute();

  useEffect(() => {
    void hydrateSession();
    void hydrateExpenses();
    void registerForPushNotificationsAsync().then(setPushState);

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      // Foreground notification received
    });
    const responseSub = Notifications.addNotificationResponseReceivedListener(() => {
      // Notification tapped by user
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [hydrateSession, hydrateExpenses, setPushState]);

  useEffect(() => {
    if (!isAuthenticated || isMockSession) return;
    // Sync local SQLite expenses & hydrate tasks/budgets when signed in
    void expenseSyncEngine.syncNow().catch(() => undefined);
    void fetchTasksFromServer();
    void fetchBudgetsFromServer();
  }, [isAuthenticated, isMockSession, fetchTasksFromServer, fetchBudgetsFromServer]);

  if (!hasHydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={BRAND_COLORS.emerald500} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen
          name="search"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen
          name="expenses-reference"
          options={{ presentation: 'card', headerShown: false }}
        />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
      </Stack>
      <ToastHost />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <AppShell />
          </QueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
