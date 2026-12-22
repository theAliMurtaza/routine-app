import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BellRing, PieChart, Plus } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { useExpenseCacheStore } from '@/modules/expenses/useExpenseCacheStore';
import { useToastStore } from '@/stores/useToastStore';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { EmptyState } from '@/components/ui/EmptyState';
import { AppButton } from '@/components/ui/AppButton';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { SpendingAlertBanner } from '@/components/budgets/SpendingAlertBanner';
import { BudgetFormModal } from '@/components/budgets/BudgetFormModal';
import { BudgetFormInput, BudgetWithUsage } from '@/types/budget';
import { formatCurrency } from '@/utils/currency';
import { triggerImmediateAlertNotification } from '@/services/notificationService';

export default function BudgetsScreen() {
  const { colors } = useAppTheme();
  const currency = usePreferencesStore((s) => s.currency);
  const defaultThreshold = usePreferencesStore((s) => s.defaultAlertThresholdPct);

  const budgets = useBudgetStore((s) => s.budgets);
  const addBudget = useBudgetStore((s) => s.addBudget);
  const updateBudget = useBudgetStore((s) => s.updateBudget);
  const deleteBudget = useBudgetStore((s) => s.deleteBudget);
  const getBudgetsWithUsage = useBudgetStore((s) => s.getBudgetsWithUsage);
  const getSpendingAlerts = useBudgetStore((s) => s.getSpendingAlerts);
  const showToast = useToastStore((s) => s.showToast);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetWithUsage | null>(null);

  const liveExpenses = useExpenseCacheStore((s) => s.expenses);
  const budgetsWithUsage = useMemo(
    () => getBudgetsWithUsage(currency),
    [budgets, liveExpenses, currency, getBudgetsWithUsage]
  );
  const alerts = useMemo(
    () => getSpendingAlerts(currency),
    [budgets, liveExpenses, currency, getSpendingAlerts]
  );

  const totals = useMemo(() => {
    const limit = budgetsWithUsage.reduce((acc, b) => acc + b.limitAmount, 0);
    const spent = budgetsWithUsage.reduce((acc, b) => acc + b.spentAmount, 0);
    const pct = limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0;
    return { limit, spent, remaining: limit - spent, pct };
  }, [budgetsWithUsage]);

  const handleOpenCreate = () => {
    setEditingBudget(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (budget: BudgetWithUsage) => {
    setEditingBudget(budget);
    setModalVisible(true);
  };

  const handleSubmit = async (values: BudgetFormInput) => {
    if (editingBudget) {
      await updateBudget(editingBudget.id, values);
      showToast('Budget updated', 'success', values.name);
    } else {
      await addBudget(values, currency);
      showToast('Budget created', 'success', values.name);
    }
  };

  const handleDelete = (budget: BudgetWithUsage) => {
    Alert.alert('Delete Budget', `Remove "${budget.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteBudget(budget.id);
          showToast('Budget deleted', 'info', budget.name);
        },
      },
    ]);
  };

  const handleTestAlertNotification = async () => {
    const topAlert = alerts[0];
    await triggerImmediateAlertNotification(
      topAlert ? `SpendFlow Alert: ${topAlert.budgetName}` : 'SpendFlow Budget Check',
      topAlert
        ? topAlert.message
        : 'All your active budgets are currently within safe spending limits.'
    );
    showToast('Alert notification queued', 'info', 'Arrives in ~2 seconds');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Budgets & Alerts"
          subtitle="Live spending limits powered by Expense Adapter"
        />

        {/* Aggregate Budget Hero */}
        <LinearGradient
          colors={['#065F46', '#047857', '#10B981']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 22, padding: 18, marginBottom: 18 }}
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
              Total Active Caps ({budgetsWithUsage.length})
            </Text>
            <Text style={{ color: '#ECFDF5', fontSize: 13, fontWeight: '800' }}>
              {totals.pct}% used
            </Text>
          </View>

          <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '900' }}>
            {formatCurrency(totals.spent, currency)}{' '}
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#D1FAE5' }}>
              / {formatCurrency(totals.limit, currency)}
            </Text>
          </Text>

          <View
            style={{
              height: 8,
              borderRadius: 4,
              backgroundColor: 'rgba(255,255,255,0.22)',
              overflow: 'hidden',
              marginTop: 14,
              marginBottom: 10,
            }}
          >
            <View
              style={{
                width: `${totals.pct}%`,
                height: '100%',
                backgroundColor: totals.pct >= 90 ? '#FCD34D' : '#FFFFFF',
                borderRadius: 4,
              }}
            />
          </View>

          <Text style={{ color: '#ECFDF5', fontSize: 12.5, fontWeight: '600' }}>
            {totals.remaining >= 0
              ? `${formatCurrency(totals.remaining, currency)} remaining across all categories`
              : `${formatCurrency(Math.abs(totals.remaining), currency)} over combined budget caps`}
          </Text>
        </LinearGradient>

        {/* Spending Alerts */}
        <SectionTitle title={`Active Spending Alerts (${alerts.length})`} />
        {alerts.length > 0 ? (
          <View style={{ marginBottom: 14 }}>
            {alerts.map((alert) => (
              <SpendingAlertBanner key={alert.budgetId} alert={alert} />
            ))}
            <AppButton
              label="Test Local Alert Notification"
              variant="secondary"
              size="sm"
              leftIcon={<BellRing size={15} color={BRAND_COLORS.emerald600} />}
              onPress={handleTestAlertNotification}
            />
          </View>
        ) : (
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              No spending thresholds breached. You are on track!
            </Text>
          </View>
        )}

        {/* Category Budget Cards */}
        <SectionTitle title="Category Budgets" />
        {budgetsWithUsage.length === 0 ? (
          <EmptyState
            icon={<PieChart size={28} color={BRAND_COLORS.emerald500} />}
            title="No budgets configured"
            description="Set monthly or weekly limits for categories like Food & Dining or Transport to receive proactive alerts."
            actionLabel="Create First Budget"
            onAction={handleOpenCreate}
          />
        ) : (
          budgetsWithUsage.map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              currency={currency}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
            />
          ))
        )}
      </ScrollView>

      <Pressable
        onPress={handleOpenCreate}
        accessibilityLabel="Create Budget"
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

      <BudgetFormModal
        visible={modalVisible}
        editingBudget={editingBudget}
        defaultThresholdPct={defaultThreshold}
        currency={currency}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
      />
    </SafeAreaView>
  );
}
