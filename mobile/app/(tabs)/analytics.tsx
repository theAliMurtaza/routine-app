import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Activity, CheckCircle2, Search, TrendingUp, Wallet } from 'lucide-react-native';
import { expenseAdapter } from '@/adapters';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS, CHART_PALETTE } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useTaskStore } from '@/stores/useTaskStore';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { AppCard } from '@/components/ui/AppCard';
import { StatCard } from '@/components/ui/StatCard';
import { Chip } from '@/components/ui/Chip';
import { Badge } from '@/components/ui/Badge';
import { SpendingTrendChart } from '@/components/charts/SpendingTrendChart';
import { CategoryDonutChart } from '@/components/charts/CategoryDonutChart';
import { TaskPriorityChart } from '@/components/charts/TaskPriorityChart';
import { formatCurrency } from '@/utils/currency';

type RangeDays = 7 | 30 | 90;

export default function AnalyticsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const currency = usePreferencesStore((s) => s.currency);
  const tasks = useTaskStore((s) => s.tasks);
  const getTaskStats = useTaskStore((s) => s.getStats);

  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const liveExpenses = useExpenseCacheStore((s) => s.expenses);
  const snapshot = useMemo(
    () => expenseAdapter.getAnalyticsSnapshot(rangeDays),
    [rangeDays, liveExpenses]
  );
  const taskStats = useMemo(() => getTaskStats(), [tasks, getTaskStats]);

  const categories = useMemo(
    () => ['All', ...snapshot.byCategory.map((c) => c.category)],
    [snapshot.byCategory]
  );

  const filteredCategoryBreakdown = useMemo(
    () =>
      selectedCategory === 'All'
        ? snapshot.byCategory
        : snapshot.byCategory.filter((c) => c.category === selectedCategory),
    [snapshot.byCategory, selectedCategory]
  );

  const avgDailySpend = useMemo(
    () => snapshot.totalSpent / rangeDays,
    [snapshot.totalSpent, rangeDays]
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Analytics"
          subtitle="Interactive spending & productivity insights"
          rightSlot={
            <Pressable
              onPress={() => router.push('/search')}
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Search all records"
            >
              <Search size={18} color={colors.textPrimary} />
            </Pressable>
          }
        />

        {/* Time Range Filter */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          {([7, 30, 90] as RangeDays[]).map((days) => (
            <Chip
              key={days}
              label={days === 7 ? '7 Days' : days === 30 ? '30 Days' : '90 Days'}
              selected={rangeDays === days}
              onPress={() => setRangeDays(days)}
            />
          ))}
        </View>

        {/* KPI Grid */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <StatCard
            label="Period Spend"
            value={formatCurrency(snapshot.totalSpent, currency, { compact: true })}
            subtitle={`${snapshot.transactionCount} transactions`}
            icon={<Wallet size={16} color={BRAND_COLORS.emerald500} />}
          />
          <StatCard
            label="Daily Average"
            value={formatCurrency(avgDailySpend, currency)}
            subtitle={`${snapshot.percentChange >= 0 ? '+' : ''}${snapshot.percentChange}% vs prev`}
            icon={<TrendingUp size={16} color="#0EA5E9" />}
            accentColor="#0EA5E9"
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
          <StatCard
            label="Task Completion"
            value={`${taskStats.completionRatePct}%`}
            subtitle={`${taskStats.completed} of ${taskStats.total} done`}
            icon={<CheckCircle2 size={16} color={BRAND_COLORS.emerald500} />}
          />
          <StatCard
            label="Top Category"
            value={snapshot.byCategory[0]?.category.split(' ')[0] ?? 'N/A'}
            subtitle={
              snapshot.byCategory[0]
                ? formatCurrency(snapshot.byCategory[0].totalAmount, currency)
                : 'No spend'
            }
            icon={<Activity size={16} color="#F59E0B" />}
            accentColor="#F59E0B"
          />
        </View>

        {/* Spending Trend Chart */}
        <SectionTitle title="Spending Trend" />
        <AppCard style={{ marginBottom: 18 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.textMuted, fontWeight: '600' }}>
              Tap any bar to inspect daily spend
            </Text>
            {snapshot.isMock ? <Badge label="Mock Expense Data" tone="violet" /> : null}
          </View>
          <SpendingTrendChart data={snapshot.dailyTrend} currency={currency} />
        </AppCard>

        {/* Category Filter & Donut */}
        <SectionTitle title="Category Breakdown" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
        >
          {categories.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={selectedCategory === cat}
              onPress={() => setSelectedCategory(cat)}
            />
          ))}
        </ScrollView>

        <AppCard style={{ marginBottom: 16 }}>
          <CategoryDonutChart
            categories={filteredCategoryBreakdown}
            totalSpent={filteredCategoryBreakdown.reduce((a, b) => a + b.totalAmount, 0)}
            currency={currency}
          />
        </AppCard>

        {/* Category Detail List */}
        <AppCard style={{ marginBottom: 18 }} padding={14}>
          {filteredCategoryBreakdown.map((item, idx) => (
            <View
              key={item.category}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 10,
                borderBottomWidth: idx === filteredCategoryBreakdown.length - 1 ? 0 : 1,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                  }}
                />
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
                    {item.category}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {item.transactionCount} transaction{item.transactionCount === 1 ? '' : 's'}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                  {formatCurrency(item.totalAmount, currency)}
                </Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>
                  {item.percentage.toFixed(1)}%
                </Text>
              </View>
            </View>
          ))}
        </AppCard>

        {/* Task Priority Distribution */}
        <SectionTitle title="Task Priority Breakdown" />
        <AppCard>
          <TaskPriorityChart counts={taskStats.byPriority} total={taskStats.total} />
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}
