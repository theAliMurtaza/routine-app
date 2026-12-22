import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import { BudgetWithUsage } from '@/types/budget';
import { AppCard } from '@/components/ui/AppCard';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatCurrency } from '@/utils/currency';

interface BudgetCardProps {
  budget: BudgetWithUsage;
  currency: string;
  onEdit?: (budget: BudgetWithUsage) => void;
  onDelete?: (budget: BudgetWithUsage) => void;
}

export function BudgetCard({ budget, currency, onEdit, onDelete }: BudgetCardProps) {
  const { colors } = useAppTheme();

  const statusMeta: Record<
    BudgetWithUsage['status'],
    { color: string; tone: BadgeTone; label: string }
  > = {
    healthy: { color: colors.success, tone: 'emerald', label: 'On Track' },
    warning: { color: colors.warning, tone: 'amber', label: 'Near Limit' },
    exceeded: { color: colors.danger, tone: 'rose', label: 'Exceeded' },
  };

  const meta = statusMeta[budget.status];

  return (
    <AppCard padding={16} style={{ marginBottom: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
            {budget.name}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
            {budget.category} • {budget.period.charAt(0).toUpperCase() + budget.period.slice(1)} • Alert at {budget.alertThresholdPct}%
          </Text>
        </View>
        <Badge label={meta.label} tone={meta.tone} />
      </View>

      <ProgressBar percentage={budget.utilizationPct} color={meta.color} height={9} />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 10,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
          {formatCurrency(budget.spentAmount, currency)}{' '}
          <Text style={{ fontWeight: '500', color: colors.textMuted }}>
            of {formatCurrency(budget.limitAmount, currency)}
          </Text>
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: budget.remainingAmount < 0 ? colors.danger : colors.accent,
            }}
          >
            {budget.remainingAmount < 0
              ? `${formatCurrency(Math.abs(budget.remainingAmount), currency)} over`
              : `${formatCurrency(budget.remainingAmount, currency)} left`}
          </Text>
          {onEdit ? (
            <Pressable onPress={() => onEdit(budget)} hitSlop={8}>
              <Pencil size={15} color={colors.textMuted} />
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable onPress={() => onDelete(budget)} hitSlop={8}>
              <Trash2 size={15} color={colors.danger} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </AppCard>
  );
}
