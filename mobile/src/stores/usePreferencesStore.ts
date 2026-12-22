import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CurrencyCode, ThemeMode } from '@/types/common';
import { PushRegistrationState } from '@/types/notification';
import { apiRequest } from '@/services/apiClient';

interface PreferencesState {
  themeMode: ThemeMode;
  currency: CurrencyCode;
  defaultAlertThresholdPct: number;
  pushNotificationsEnabled: boolean;
  taskRemindersEnabled: boolean;
  budgetAlertsEnabled: boolean;
  weeklySummaryEnabled: boolean;
  firstDayOfWeek: number; // 0 = Sun, 1 = Mon
  pushState: PushRegistrationState;

  setThemeMode: (mode: ThemeMode) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setDefaultAlertThresholdPct: (pct: number) => void;
  togglePreference: (
    key:
      | 'pushNotificationsEnabled'
      | 'taskRemindersEnabled'
      | 'budgetAlertsEnabled'
      | 'weeklySummaryEnabled'
  ) => void;
  setFirstDayOfWeek: (day: number) => void;
  setPushState: (pushState: PushRegistrationState) => void;
  syncPreferencesToServer: () => Promise<void>;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      themeMode: 'system',
      currency: 'PKR',
      defaultAlertThresholdPct: 80,
      pushNotificationsEnabled: true,
      taskRemindersEnabled: true,
      budgetAlertsEnabled: true,
      weeklySummaryEnabled: true,
      firstDayOfWeek: 1,
      pushState: {
        permissionStatus: 'unknown',
        expoPushToken: null,
        fcmDeviceToken: null,
        lastSyncedAt: null,
      },

      setThemeMode: (themeMode) => {
        set({ themeMode });
        void get().syncPreferencesToServer();
      },
      setCurrency: (currency) => {
        set({ currency });
        void get().syncPreferencesToServer();
      },
      setDefaultAlertThresholdPct: (defaultAlertThresholdPct) => {
        set({ defaultAlertThresholdPct });
        void get().syncPreferencesToServer();
      },
      togglePreference: (key) => {
        set((state) => ({ [key]: !state[key] }));
        void get().syncPreferencesToServer();
      },
      setFirstDayOfWeek: (firstDayOfWeek) => {
        set({ firstDayOfWeek });
        void get().syncPreferencesToServer();
      },
      setPushState: (pushState) => set({ pushState }),

      syncPreferencesToServer: async () => {
        const s = get();
        try {
          await apiRequest('/preferences', {
            method: 'PATCH',
            body: JSON.stringify({
              theme_mode: s.themeMode,
              currency_code: s.currency,
              default_alert_threshold_pct: s.defaultAlertThresholdPct,
              push_notifications_enabled: s.pushNotificationsEnabled,
              task_reminders_enabled: s.taskRemindersEnabled,
              budget_alerts_enabled: s.budgetAlertsEnabled,
              weekly_summary_enabled: s.weeklySummaryEnabled,
              first_day_of_week: s.firstDayOfWeek,
            }),
          });
        } catch {
          // Persisted locally via AsyncStorage when backend is offline.
        }
      },
    }),
    {
      name: 'spendflow-preferences-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        themeMode: state.themeMode,
        currency: state.currency,
        defaultAlertThresholdPct: state.defaultAlertThresholdPct,
        pushNotificationsEnabled: state.pushNotificationsEnabled,
        taskRemindersEnabled: state.taskRemindersEnabled,
        budgetAlertsEnabled: state.budgetAlertsEnabled,
        weeklySummaryEnabled: state.weeklySummaryEnabled,
        firstDayOfWeek: state.firstDayOfWeek,
      }),
    }
  )
);
