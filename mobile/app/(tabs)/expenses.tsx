import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, Receipt, Search } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useToastStore } from '@/stores/useToastStore';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppInput } from '@/components/ui/AppInput';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ExpenseCard } from '@/components/expenses/ExpenseCard';
import { ExpenseFormModal } from '@/components/expenses/ExpenseFormModal';
import { SyncStatusBar } from '@/components/expenses/SyncStatusBar';
import { EXPENSE_CATEGORIES } from '@/types/common';
import { ExpenseRecord } from '@/modules/expenses/types';
import { ExpenseFormValues } from '@/modules/expenses/validation';
import {
  useCreateExpenseMutation,
  useDeleteExpenseMutation,
  useExpensesQuery,
  useSyncExpensesMutation,
  useUpdateExpenseMutation,
} from '@/modules/expenses/useExpenses';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { formatCurrency } from '@/utils/currency';

export default function ExpensesScreen() {
  const { colors } = useAppTheme();
  const currency = usePreferencesStore((s) => s.currency);
  const showToast = useToastStore((s) => s.showToast);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);

  const pendingCount = useExpenseCacheStore((s) => s.pendingCount);
  const lastSyncedAt = useExpenseCacheStore((s) => s.lastSyncedAt);
  const isSyncing = useExpenseCacheStore((s) => s.isSyncing);

  const filter = useMemo(
    () => ({
      search: searchQuery.trim() || undefined,
      category: selectedCategory === 'All' ? undefined : selectedCategory,
    }),
    [searchQuery, selectedCategory]
  );

  const { data: expenses = [], isRefetching, refetch } = useExpensesQuery(filter);
  const createMutation = useCreateExpenseMutation();
  const updateMutation = useUpdateExpenseMutation();
  const deleteMutation = useDeleteExpenseMutation();
  const syncMutation = useSyncExpensesMutation();

  const totalDisplayed = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const handleOpenCreate = () => {
    setEditingExpense(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (expense: ExpenseRecord) => {
    setEditingExpense(expense);
    setModalVisible(true);
  };

  const handleSubmit = async (values: ExpenseFormValues) => {
    if (editingExpense) {
      await updateMutation.mutateAsync({
        id: editingExpense.id,
        input: {
          title: values.title,
          amount: Number(values.amount).toFixed(2),
          currency,
          category: values.category,
          spent_on: values.spentOn,
          payment_method: values.paymentMethod,
          notes: values.notes || null,
          is_recurring: values.isRecurring,
          client_updated_at: new Date().toISOString(),
        },
      });
      showToast('Expense updated', 'success', values.title);
    } else {
      await createMutation.mutateAsync({
        title: values.title,
        amount: Number(values.amount).toFixed(2),
        currency,
        category: values.category,
        spent_on: values.spentOn,
        payment_method: values.paymentMethod,
        notes: values.notes || null,
        is_recurring: values.isRecurring,
      });
      showToast('Expense recorded', 'success', values.title);
    }
  };

  const handleDelete = (expense: ExpenseRecord) => {
    Alert.alert('Delete Expense', `Remove "${expense.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteMutation.mutateAsync(expense.id);
          showToast('Expense deleted', 'info', expense.title);
        },
      },
    ]);
  };

  const handleSyncNow = async () => {
    try {
      const result = await syncMutation.mutateAsync();
      showToast(
        'Sync complete',
        'success',
        `Pushed ${result.pushedCount}, pulled ${result.pulledCount}`
      );
    } catch {
      showToast(
        'Offline mode',
        'warning',
        'Server unreachable — changes stay safe in SQLite'
      );
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 18, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || isSyncing}
            onRefresh={() => {
              void handleSyncNow();
              void refetch();
            }}
            tintColor={BRAND_COLORS.emerald500}
          />
        }
        ListHeaderComponent={
          <View>
            <ScreenHeader
              title="Expenses"
              subtitle="Offline-first SQLite ledger with cloud sync"
            />

            <LinearGradient
              colors={['#064E3B', '#047857', '#10B981']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: 20, padding: 18, marginBottom: 14 }}
            >
              <Text style={{ color: '#A7F3D0', fontSize: 12.5, fontWeight: '600' }}>
                {selectedCategory === 'All' ? 'Total Recorded Spend' : `${selectedCategory} Spend`}
              </Text>
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 30,
                  fontWeight: '900',
                  letterSpacing: -0.6,
                  marginTop: 4,
                }}
              >
                {formatCurrency(totalDisplayed, currency)}
              </Text>
              <Text style={{ color: '#D1FAE5', fontSize: 12.5, marginTop: 4 }}>
                {expenses.length} transaction{expenses.length === 1 ? '' : 's'} shown
              </Text>
            </LinearGradient>

            <SyncStatusBar
              pendingCount={pendingCount}
              isSyncing={isSyncing}
              lastSyncedAt={lastSyncedAt}
              onSyncNow={handleSyncNow}
            />

            <AppInput
              placeholder="Search merchant, category, or notes..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<Search size={18} color={colors.textMuted} />}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 14 }}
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
        }
        renderItem={({ item }) => (
          <ExpenseCard
            expense={item}
            currency={currency}
            onEdit={handleOpenEdit}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={<Receipt size={28} color={BRAND_COLORS.emerald500} />}
            title="No expenses recorded yet"
            description="Add your first expense — it saves immediately to SQLite offline and syncs to SpendFlow automatically."
            actionLabel="Add Expense"
            onAction={handleOpenCreate}
          />
        }
      />

      <Pressable
        onPress={handleOpenCreate}
        accessibilityLabel="Add Expense"
        style={{
          position: 'absolute',
          right: 20,
          bottom: 22,
          width: 58,
          height: 58,
          borderRadius: 20,
          backgroundColor: BRAND_COLORS.emerald500,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#047857',
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Plus size={26} color="#FFFFFF" />
      </Pressable>

      <ExpenseFormModal
        visible={modalVisible}
        editingExpense={editingExpense}
        currency={currency}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
      />
    </SafeAreaView>
  );
}
