import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Search } from 'lucide-react-native';
import { expenseAdapter } from '@/adapters';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useTaskStore } from '@/stores/useTaskStore';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { AppInput } from '@/components/ui/AppInput';
import { AppCard } from '@/components/ui/AppCard';
import { Badge } from '@/components/ui/Badge';
import { Chip } from '@/components/ui/Chip';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { TaskCard } from '@/components/tasks/TaskCard';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { EXPENSE_CATEGORIES } from '@/types/common';
import { formatCurrency } from '@/utils/currency';
import { formatShortDate } from '@/utils/date';

export default function GlobalSearchScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const currency = usePreferencesStore((s) => s.currency);
  const tasks = useTaskStore((s) => s.tasks);
  const toggleTaskStatus = useTaskStore((s) => s.toggleTaskStatus);
  const budgets = useBudgetStore((s) => s.budgets);
  const getBudgetsWithUsage = useBudgetStore((s) => s.getBudgetsWithUsage);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const q = query.trim().toLowerCase();

  const matchingTasks = useMemo(
    () =>
      tasks.filter((t) => {
        if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
        if (!q) return true;
        return `${t.title} ${t.description ?? ''} ${t.category}`.toLowerCase().includes(q);
      }),
    [tasks, q, selectedCategory]
  );

  const matchingBudgets = useMemo(
    () =>
      getBudgetsWithUsage(currency).filter((b) => {
        if (selectedCategory !== 'All' && b.category !== selectedCategory) return false;
        if (!q) return true;
        return `${b.name} ${b.category}`.toLowerCase().includes(q);
      }),
    [budgets, currency, getBudgetsWithUsage, q, selectedCategory]
  );

  const liveExpenses = useExpenseCacheStore((s) => s.expenses);
  const matchingExpenses = useMemo(
    () =>
      expenseAdapter.searchExpenses(
        query,
        selectedCategory === 'All' ? undefined : selectedCategory
      ),
    [query, selectedCategory, liveExpenses]
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: 18, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <Pressable
            onPress={() => router.back()}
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
          >
            <ArrowLeft size={19} color={colors.textPrimary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: colors.textPrimary }}>
              Global Search
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Search tasks, budgets & expenses
            </Text>
          </View>
        </View>

        <AppInput
          placeholder="Search anything (e.g., Food, Fiber, Bill)..."
          value={query}
          onChangeText={setQuery}
          autoFocus
          leftIcon={<Search size={18} color={colors.textMuted} />}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
        >
          {['All', ...EXPENSE_CATEGORIES].map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={selectedCategory === cat}
              onPress={() => setSelectedCategory(cat)}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingTop: 6, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <SectionTitle title={`Tasks (${matchingTasks.length})`} />
        {matchingTasks.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 16 }}>
            No tasks match your filter.
          </Text>
        ) : (
          matchingTasks.slice(0, 6).map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              compact
              onToggle={(id) => void toggleTaskStatus(id)}
            />
          ))
        )}

        <SectionTitle title={`Budgets (${matchingBudgets.length})`} />
        {matchingBudgets.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 16 }}>
            No budgets match your filter.
          </Text>
        ) : (
          matchingBudgets.map((b) => (
            <BudgetCard key={b.id} budget={b} currency={currency} />
          ))
        )}

        <SectionTitle title={`Expenses (${matchingExpenses.length})`} />
        {matchingExpenses.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            No expenses match your filter.
          </Text>
        ) : (
          matchingExpenses.slice(0, 8).map((exp) => (
            <AppCard key={exp.id} padding={14} style={{ marginBottom: 10 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: colors.textPrimary }}>
                    {exp.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                    {exp.category} • {formatShortDate(exp.spentOn)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary }}>
                    {formatCurrency(exp.amount, currency)}
                  </Text>
                  <Badge
                    label={exp.syncStatus === 'synced' ? 'Synced' : 'Pending Sync'}
                    tone={exp.syncStatus === 'synced' ? 'emerald' : 'amber'}
                  />
                </View>
              </View>
            </AppCard>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
