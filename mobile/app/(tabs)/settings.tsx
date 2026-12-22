import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Coins,
  Database,
  LogOut,
  Moon,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
} from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useToastStore } from '@/stores/useToastStore';
import { useAuthStore } from '@/modules/auth/useAuthStore';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { expenseSyncEngine } from '@/modules/expenses/syncEngine';
import { queryClient } from '@/services/queryClient';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { AppCard } from '@/components/ui/AppCard';
import { Badge } from '@/components/ui/Badge';
import { Chip } from '@/components/ui/Chip';
import { AppButton } from '@/components/ui/AppButton';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { CurrencyCode, SUPPORTED_CURRENCIES, ThemeMode } from '@/types/common';
import {
  registerForPushNotificationsAsync,
  triggerImmediateAlertNotification,
} from '@/services/notificationService';
import { getApiBaseUrl } from '@/services/apiClient';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const themeMode = usePreferencesStore((s) => s.themeMode);
  const currency = usePreferencesStore((s) => s.currency);
  const defaultAlertThresholdPct = usePreferencesStore((s) => s.defaultAlertThresholdPct);
  const pushNotificationsEnabled = usePreferencesStore((s) => s.pushNotificationsEnabled);
  const taskRemindersEnabled = usePreferencesStore((s) => s.taskRemindersEnabled);
  const budgetAlertsEnabled = usePreferencesStore((s) => s.budgetAlertsEnabled);
  const weeklySummaryEnabled = usePreferencesStore((s) => s.weeklySummaryEnabled);
  const pushState = usePreferencesStore((s) => s.pushState);

  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);
  const setCurrency = usePreferencesStore((s) => s.setCurrency);
  const setDefaultAlertThresholdPct = usePreferencesStore(
    (s) => s.setDefaultAlertThresholdPct
  );
  const togglePreference = usePreferencesStore((s) => s.togglePreference);
  const setPushState = usePreferencesStore((s) => s.setPushState);
  const showToast = useToastStore((s) => s.showToast);

  const user = useAuthStore((s) => s.user);
  const isMockSession = useAuthStore((s) => s.isMockSession);
  const signOut = useAuthStore((s) => s.signOut);

  const pendingSyncCount = useExpenseCacheStore((s) => s.pendingCount);
  const isSyncing = useExpenseCacheStore((s) => s.isSyncing);

  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);

  const selectedCurrencyMeta =
    SUPPORTED_CURRENCIES.find((c) => c.code === currency) ?? SUPPORTED_CURRENCIES[0];

  const handleRefreshPush = async () => {
    const result = await registerForPushNotificationsAsync();
    setPushState(result);
    showToast(
      result.permissionStatus === 'granted'
        ? 'Notification permissions active'
        : 'Notification permission denied',
      result.permissionStatus === 'granted' ? 'success' : 'warning'
    );
  };

  const handleSendTestLocal = async () => {
    await triggerImmediateAlertNotification(
      'SpendFlow Reminder Check',
      'Local Expo Notifications and Android channels are configured.'
    );
    showToast('Test notification scheduled', 'info', 'Arrives in ~2 seconds');
  };

  const handleManualSync = async () => {
    try {
      const res = await expenseSyncEngine.syncNow();
      showToast(
        'Expenses synced',
        'success',
        `Pushed ${res.pushedCount}, pulled ${res.pulledCount}`
      );
    } catch {
      showToast('Sync deferred', 'warning', 'Server unreachable — stored in SQLite');
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your current SpendFlow session on this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          queryClient.clear();
          showToast('Signed out', 'info');
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Settings"
          subtitle="Account, appearance, currency & notifications"
        />

        {/* Authenticated Profile Card */}
        <AppCard style={{ marginBottom: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 18,
                backgroundColor: BRAND_COLORS.emerald600,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>
                {user?.avatarInitials ?? 'SF'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.textPrimary }}>
                {user?.fullName ?? 'SpendFlow User'}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textMuted, marginBottom: 6 }}>
                {user?.email ?? 'Not signed in'}
              </Text>
              <Badge
                label={isMockSession ? 'Offline Local Mode' : 'JWT Session Active'}
                tone={isMockSession ? 'amber' : 'emerald'}
              />
            </View>
          </View>
        </AppCard>

        {/* Appearance & Currency */}
        <SectionTitle title="Appearance & Localization" />
        <AppCard style={{ marginBottom: 18 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              marginBottom: 12,
            }}
          >
            <Moon size={18} color={BRAND_COLORS.emerald500} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
              Theme Mode
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
            {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
              <Chip
                key={mode}
                label={mode.charAt(0).toUpperCase() + mode.slice(1)}
                selected={themeMode === mode}
                onPress={() => {
                  setThemeMode(mode);
                  showToast(`Theme set to ${mode}`, 'info');
                }}
              />
            ))}
          </View>

          <View
            style={{
              height: 1,
              backgroundColor: colors.border,
              marginBottom: 14,
            }}
          />

          <Pressable
            onPress={() => setCurrencyModalOpen(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Coins size={18} color={BRAND_COLORS.emerald500} />
              <View>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                  Display Currency
                </Text>
                <Text style={{ fontSize: 12.5, color: colors.textMuted }}>
                  {selectedCurrencyMeta.name} ({selectedCurrencyMeta.symbol})
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Badge label={currency} tone="emerald" />
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
          </Pressable>
        </AppCard>

        {/* Notifications & Budget Alerts */}
        <SectionTitle title="Notifications & Reminders" />
        <AppCard style={{ marginBottom: 18 }}>
          {(
            [
              {
                key: 'pushNotificationsEnabled',
                label: 'Remote Push (FCM / Expo)',
                sub: 'Receive alerts from SpendFlow backend',
                value: pushNotificationsEnabled,
              },
              {
                key: 'taskRemindersEnabled',
                label: 'Task Deadline Reminders',
                sub: 'Local alerts ahead of scheduled deadlines',
                value: taskRemindersEnabled,
              },
              {
                key: 'budgetAlertsEnabled',
                label: 'Budget Spending Alerts',
                sub: 'Warn when category usage crosses threshold',
                value: budgetAlertsEnabled,
              },
              {
                key: 'weeklySummaryEnabled',
                label: 'Weekly Digest',
                sub: 'Summary of spending & completed tasks',
                value: weeklySummaryEnabled,
              },
            ] as const
          ).map((row, idx) => (
            <View
              key={row.key}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 10,
                borderBottomWidth: idx === 3 ? 0 : 1,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '700', color: colors.textPrimary }}>
                  {row.label}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>{row.sub}</Text>
              </View>
              <Switch
                value={row.value}
                onValueChange={() => togglePreference(row.key)}
                trackColor={{ false: colors.border, true: BRAND_COLORS.emerald500 }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}

          <View
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: colors.textSecondary,
                marginBottom: 8,
              }}
            >
              Default Budget Alert Threshold ({defaultAlertThresholdPct}%)
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {[70, 80, 90, 95].map((pct) => (
                <Chip
                  key={pct}
                  label={`${pct}%`}
                  selected={defaultAlertThresholdPct === pct}
                  onPress={() => setDefaultAlertThresholdPct(pct)}
                />
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <AppButton
                  label="Verify Push"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Smartphone size={15} color={BRAND_COLORS.emerald600} />}
                  onPress={handleRefreshPush}
                  fullWidth
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label="Test Alert"
                  variant="outline"
                  size="sm"
                  leftIcon={<Bell size={15} color={colors.textPrimary} />}
                  onPress={handleSendTestLocal}
                  fullWidth
                />
              </View>
            </View>
            <Text style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 8 }}>
              Permission: {pushState.permissionStatus.toUpperCase()} • API: {getApiBaseUrl()}
            </Text>
          </View>
        </AppCard>

        {/* Offline Sync & Account Actions */}
        <SectionTitle title="Data Sync & Security" />
        <AppCard style={{ marginBottom: 16 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Database size={18} color={BRAND_COLORS.emerald500} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                  SQLite Offline Ledger
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {pendingSyncCount === 0
                    ? 'All local expenses synced'
                    : `${pendingSyncCount} pending upload${pendingSyncCount === 1 ? '' : 's'}`}
                </Text>
              </View>
            </View>
            <AppButton
              label={isSyncing ? 'Syncing...' : 'Sync Now'}
              variant="secondary"
              size="sm"
              loading={isSyncing}
              leftIcon={<RefreshCw size={14} color={BRAND_COLORS.emerald600} />}
              onPress={handleManualSync}
            />
          </View>

          <AppButton
            label={isMockSession ? 'Sign In / Create Account' : 'Sign Out'}
            variant={isMockSession ? 'primary' : 'danger'}
            leftIcon={<LogOut size={16} color="#FFFFFF" />}
            onPress={handleSignOut}
            fullWidth
          />
        </AppCard>

        {/* System Status Footer */}
        <AppCard elevated padding={14}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Server size={16} color={BRAND_COLORS.emerald500} />
            <Text style={{ fontSize: 12.5, color: colors.textSecondary, flex: 1 }}>
              SpendFlow v1.0.0 • Auth: SecureStore JWT • Storage: Expo SQLite + PostgreSQL
            </Text>
            <ShieldCheck size={16} color={BRAND_COLORS.emerald500} />
          </View>
        </AppCard>
      </ScrollView>

      {/* Currency Picker Modal */}
      <BottomSheetModal
        visible={currencyModalOpen}
        title="Select Currency"
        subtitle="Applies across Dashboard, Expenses, Budgets, and Analytics"
        onClose={() => setCurrencyModalOpen(false)}
      >
        {SUPPORTED_CURRENCIES.map((item) => {
          const isSelected = item.code === currency;
          return (
            <Pressable
              key={item.code}
              onPress={() => {
                setCurrency(item.code as CurrencyCode);
                setCurrencyModalOpen(false);
                showToast(`Currency updated to ${item.code}`, 'success');
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 13,
                paddingHorizontal: 14,
                borderRadius: 14,
                marginBottom: 8,
                backgroundColor: isSelected ? colors.accentSoft : colors.inputBg,
                borderWidth: 1,
                borderColor: isSelected ? BRAND_COLORS.emerald500 : colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '800',
                    color: BRAND_COLORS.emerald600,
                    width: 48,
                  }}
                >
                  {item.symbol}
                </Text>
                <View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                    {item.code}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: colors.textMuted }}>{item.name}</Text>
                </View>
              </View>
              {isSelected ? <Badge label="Active" tone="emerald" /> : null}
            </Pressable>
          );
        })}
      </BottomSheetModal>
    </SafeAreaView>
  );
}
