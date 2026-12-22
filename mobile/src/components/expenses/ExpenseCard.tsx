import React from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  CloudOff,
  CreditCard,
  Pencil,
  Repeat,
  Trash2,
} from 'lucide-react-native';
import { ExpenseRecord } from '@/modules/expenses/types';
import { AppCard } from '@/components/ui/AppCard';
import { Badge } from '@/components/ui/Badge';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatCurrency } from '@/utils/currency';
import { formatShortDate } from '@/utils/date';

interface ExpenseCardProps {
  expense: ExpenseRecord;
  currency: string;
  onEdit?: (expense: ExpenseRecord) => void;
  onDelete?: (expense: ExpenseRecord) => void;
}

const PAYMENT_LABELS: Record<ExpenseRecord['paymentMethod'], string> = {
  cash: 'Cash',
  card: 'Card',
  bank_transfer: 'Bank',
  wallet: 'Wallet',
  other: 'Other',
};

export function ExpenseCard({
  expense,
  currency,
  onEdit,
  onDelete,
}: ExpenseCardProps) {
  const { colors } = useAppTheme();
  const isPendingSync = expense.syncStatus !== 'synced';

  return (
    <AppCard padding={14} style={{ marginBottom: 10 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 15,
                fontWeight: '700',
                color: colors.textPrimary,
                flexShrink: 1,
              }}
            >
              {expense.title}
            </Text>
            {expense.isRecurring ? <Repeat size={13} color={colors.accent} /> : null}
          </View>

          {expense.notes ? (
            <Text
              numberOfLines={1}
              style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 2 }}
            >
              {expense.notes}
            </Text>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: 8,
            }}
          >
            <Badge label={expense.category} tone="neutral" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <CreditCard size={12} color={colors.textMuted} />
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {PAYMENT_LABELS[expense.paymentMethod]} • {formatShortDate(expense.spentOn)}
              </Text>
            </View>
            {isPendingSync ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <CloudOff size={12} color={colors.warning} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.warning }}>
                  Pending sync
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 8 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.3,
            }}
          >
            {formatCurrency(expense.amount, currency)}
          </Text>

          {onEdit || onDelete ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {onEdit ? (
                <Pressable
                  onPress={() => onEdit(expense)}
                  hitSlop={8}
                  accessibilityLabel={`Edit ${expense.title}`}
                >
                  <Pencil size={15} color={colors.textMuted} />
                </Pressable>
              ) : null}
              {onDelete ? (
                <Pressable
                  onPress={() => onDelete(expense)}
                  hitSlop={8}
                  accessibilityLabel={`Delete ${expense.title}`}
                >
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </AppCard>
  );
}
