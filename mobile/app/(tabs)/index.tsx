import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Bell,
  CheckCircle2,
  Moon,
  Plus,
  Receipt,
  Search,
  Sun,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { expenseAdapter } from '@/adapters';
import { useAuthStore } from '@/modules/auth/useAuthStore';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { expenseSyncEngine } from '@/modules/expenses/syncEngine';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useTaskStore } from '@/stores/useTaskStore';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { useToastStore } from '@/stores/useToastStore';
import { AppCard } from '@/components/ui/AppCard';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SpendingTrendChart } from '@/components/charts/SpendingTrendChart';
import { CategoryDonutChart } from '@/components/charts/CategoryDonutChart';
import { SpendingAlertBanner } from '@/components/budgets/SpendingAlertBanner';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { formatCurrency } from '@/utils/currency';
import { getGreeting } from '@/utils/date';
import { TaskFormInput } from '@/types/task';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const currency = usePreferencesStore((s) => s.currency);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);

  const tasks = useTaskStore((s) => s.tasks);
  const toggleTaskStatus = useTaskStore((s) => s.toggleTaskStatus);
  const addTask = useTaskStore((s) => s.addTask);
  const fetchTasksFromServer = useTaskStore((s) => s.fetchTasksFromServer);
  const getTaskStats = useTaskStore((s) => s.getStats);

  const budgets = useBudgetStore((s) => s.budgets);
  const fetchBudgetsFromServer = useBudgetStore((s) => s.fetchBudgetsFromServer);
  const getBudgetsWithUsage = useBudgetStore((s) => s.getBudgetsWithUsage);
  const getSpendingAlerts = useBudgetStore((s) => s.getSpendingAlerts);
  const showToast = useToastStore((s) => s.showToast);

  const [refreshing, setRefreshing] = useState(false);
  const [taskModalVisible, setTaskModalVisible] = useState(false);

  const user = useAuthStore((s) => s.user);
  const liveExpenses = useExpenseCacheStore((s) => s.expenses);
  const snapshot = useMemo(
    () => expenseAdapter.getAnalyticsSnapshot(30),
    [liveExpenses]
  );
  const budgetsWithUsage = useMemo(
    () => getBudgetsWithUsage(currency),
    [budgets, liveExpenses, currency, getBudgetsWithUsage]
  );
  const alerts = useMemo(
    () => getSpendingAlerts(currency),
    [budgets, liveExpenses, currency, getSpendingAlerts]
  );
  const taskStats = useMemo(() => getTaskStats(), [tasks, getTaskStats]);

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'completed')
        .sort((a, b) => {
          const da = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
          const db = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
          return da - db;
        })
        .slice(0, 3),
    [tasks]
  );

  const totalBudgetLimit = useMemo(
    () => budgetsWithUsage.reduce((acc, b) => acc + b.limitAmount, 0),
    [budgetsWithUsage]
  );
  const overallUtilPct =
    totalBudgetLimit > 0
      ? Math.min(Math.round((snapshot.totalSpent / totalBudgetLimit) * 100), 100)
      : 0;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      expenseSyncEngine.syncNow().catch(() => undefined),
      fetchTasksFromServer(),
      fetchBudgetsFromServer(),
    ]);
    setRefreshing(false);
  };

  const handleQuickCreateTask = async (values: TaskFormInput) => {
    await addTask(values);
    showToast('Task created', 'success', values.title);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={BRAND_COLORS.emerald500}
          />
        }
      >
        {/* Top Greeting Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <LinearGradient
              colors={[BRAND_COLORS.emerald500, BRAND_COLORS.emerald700]}
              style={{
                width: 44,
                height: 44,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 16 }}>
                {user?.avatarInitials ?? 'SF'}
              </Text>
            </LinearGradient>
            <View>
              <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>
                {getGreeting()}
              </Text>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  letterSpacing: -0.3,
                }}
              >
                {user?.fullName ?? 'SpendFlow User'}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() => router.push('/search')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Global Search"
            >
              <Search size={18} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Toggle Theme"
            >
              {isDark ? (
                <Sun size={18} color="#FBBF24" />
              ) : (
                <Moon size={18} color={colors.textPrimary} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Hero Spending Overview Card */}
        <LinearGradient
          colors={['#064E3B', '#047857', '#10B981']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 20,
            marginBottom: 16,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <Text style={{ color: '#A7F3D0', fontSize: 13, fontWeight: '600' }}>
              Monthly Spending (30d)
            </Text>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.16)',
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <TrendingUp size={12} color="#ECFDF5" />
              <Text style={{ color: '#ECFDF5', fontSize: 11, fontWeight: '700' }}>
                {snapshot.isMock ? 'Mock Adapter' : 'Live Sync'}
              </Text>
            </View>
          </View>

          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 34,
              fontWeight: '900',
              letterSpacing: -1,
            }}
          >
            {formatCurrency(snapshot.totalSpent, currency)}
          </Text>

          <Text style={{ color: '#D1FAE5', fontSize: 12.5, marginTop: 4 }}>
            {snapshot.transactionCount} transactions • Avg{' '}
            {formatCurrency(snapshot.averageTransaction, currency)}/txn
          </Text>

          <View style={{ marginTop: 16 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: 6,
              }}
            >
              <Text style={{ color: '#ECFDF5', fontSize: 12, fontWeight: '600' }}>
                Budget Utilization
              </Text>
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                {overallUtilPct}% of {formatCurrency(totalBudgetLimit, currency)}
              </Text>
            </View>
            <View
              style={{
                height: 8,
                borderRadius: 4,
                backgroundColor: 'rgba(255,255,255,0.22)',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${overallUtilPct}%`,
                  height: '100%',
                  backgroundColor: overallUtilPct >= 90 ? '#FCD34D' : '#FFFFFF',
                  borderRadius: 4,
                }}
              />
            </View>
          </View>
        </LinearGradient>

        {/* Quick Actions Strip */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
          <Pressable
            onPress={() => setTaskModalVisible(true)}
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 16,
              padding: 12,
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Plus size={18} color={BRAND_COLORS.emerald500} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              New Task
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/budgets')}
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 16,
              padding: 12,
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Wallet size={18} color="#0EA5E9" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              Budgets
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/expenses')}
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 16,
              padding: 12,
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Receipt size={18} color="#8B5CF6" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              Expenses
            </Text>
          </Pressable>
        </View>

        {/* Spending Alerts */}
        {alerts.length > 0 ? (
          <View style={{ marginBottom: 12 }}>
            <SectionTitle
              title={`Spending Alerts (${alerts.length})`}
              actionLabel="Manage"
              onAction={() => router.push('/(tabs)/budgets')}
            />
            {alerts.slice(0, 2).map((alert) => (
              <SpendingAlertBanner key={alert.budgetId} alert={alert} />
            ))}
          </View>
        ) : null}

        {/* Task Productivity Snapshot */}
        <AppCard style={{ marginBottom: 18 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} color={BRAND_COLORS.emerald500} />
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                Task Progress
              </Text>
            </View>
            <Badge
              label={`${taskStats.completed}/${taskStats.total} Done`}
              tone="emerald"
            />
          </View>
          <ProgressBar
            percentage={taskStats.completionRatePct}
            color={BRAND_COLORS.emerald500}
            height={8}
          />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginTop: 10,
            }}
          >
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {taskStats.open} open • {taskStats.urgentOpen} urgent
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>
              {taskStats.completionRatePct}% complete
            </Text>
          </View>
        </AppCard>

        {/* Weekly Spending Trend Chart */}
        <SectionTitle
          title="7-Day Spending Pulse"
          actionLabel="Full Analytics"
          onAction={() => router.push('/(tabs)/analytics')}
        />
        <AppCard style={{ marginBottom: 18 }} padding={16}>
          <SpendingTrendChart data={snapshot.dailyTrend} currency={currency} />
        </AppCard>

        {/* Category Breakdown Donut */}
        <SectionTitle title="Spending by Category" />
        <AppCard style={{ marginBottom: 18 }} padding={16}>
          <CategoryDonutChart
            categories={snapshot.byCategory}
            totalSpent={snapshot.totalSpent}
            currency={currency}
          />
        </AppCard>

        {/* Upcoming Tasks Summary */}
        <SectionTitle
          title="Upcoming Tasks"
          actionLabel="See all"
          onAction={() => router.push('/(tabs)/tasks')}
        />
        {upcomingTasks.length === 0 ? (
          <AppCard>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Bell size={18} color={colors.accent} />
              <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '600' }}>
                All caught up! No pending tasks right now.
              </Text>
            </View>
          </AppCard>
        ) : (
          upcomingTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              compact
              onToggle={(id) => {
                void toggleTaskStatus(id);
                showToast('Task status updated', 'success');
              }}
            />
          ))
        )}
      </ScrollView>

      <TaskFormModal
        visible={taskModalVisible}
        onClose={() => setTaskModalVisible(false)}
        onSubmit={handleQuickCreateTask}
      />
    </SafeAreaView>
  );
}
