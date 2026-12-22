import React, { useEffect } from 'react';
import { Switch, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, Repeat } from 'lucide-react-native';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AppInput } from '@/components/ui/AppInput';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { EXPENSE_CATEGORIES } from '@/types/common';
import { ExpenseRecord, PaymentMethod } from '@/modules/expenses/types';
import {
  expenseFormSchema,
  ExpenseFormValues,
} from '@/modules/expenses/validation';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { toIsoDate } from '@/utils/date';

interface ExpenseFormModalProps {
  visible: boolean;
  editingExpense?: ExpenseRecord | null;
  currency: string;
  onClose: () => void;
  onSubmit: (values: ExpenseFormValues) => Promise<void>;
}

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'card', label: 'Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'bank_transfer', label: 'Bank' },
  { value: 'other', label: 'Other' },
];

export function ExpenseFormModal({
  visible,
  editingExpense,
  currency,
  onClose,
  onSubmit,
}: ExpenseFormModalProps) {
  const { colors } = useAppTheme();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema) as never,
    defaultValues: {
      title: '',
      amount: '',
      category: 'Food & Dining',
      spentOn: toIsoDate(new Date()),
      paymentMethod: 'card',
      notes: '',
      isRecurring: false,
    },
  });

  useEffect(() => {
    if (visible) {
      if (editingExpense) {
        reset({
          title: editingExpense.title,
          amount: editingExpense.amount.toFixed(2),
          category: editingExpense.category,
          spentOn: editingExpense.spentOn,
          paymentMethod: editingExpense.paymentMethod,
          notes: editingExpense.notes ?? '',
          isRecurring: Boolean(editingExpense.isRecurring),
        });
      } else {
        reset({
          title: '',
          amount: '',
          category: 'Food & Dining',
          spentOn: toIsoDate(new Date()),
          paymentMethod: 'card',
          notes: '',
          isRecurring: false,
        });
      }
    }
  }, [visible, editingExpense, reset]);

  const submitHandler = handleSubmit(async (data) => {
    await onSubmit(data);
    onClose();
  });

  return (
    <BottomSheetModal
      visible={visible}
      title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      subtitle="Saved offline via SQLite & synced optimistically"
      onClose={onClose}
    >
      <Controller
        control={control}
        name="amount"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label={`Amount (${currency})`}
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.amount?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="title"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Title / Merchant"
            placeholder="e.g., Whole Foods Market"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.title?.message}
          />
        )}
      />

      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: colors.textSecondary,
          marginBottom: 8,
        }}
      >
        Category
      </Text>
      <Controller
        control={control}
        name="category"
        render={({ field: { value, onChange } }) => (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {EXPENSE_CATEGORIES.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                selected={value === cat}
                onPress={() => onChange(cat)}
              />
            ))}
          </View>
        )}
      />

      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: colors.textSecondary,
          marginBottom: 8,
        }}
      >
        Payment Method
      </Text>
      <Controller
        control={control}
        name="paymentMethod"
        render={({ field: { value, onChange } }) => (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {PAYMENT_METHODS.map((pm) => (
              <Chip
                key={pm.value}
                label={pm.label}
                selected={value === pm.value}
                onPress={() => onChange(pm.value)}
              />
            ))}
          </View>
        )}
      />

      <Controller
        control={control}
        name="spentOn"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Date (YYYY-MM-DD)"
            placeholder="2026-12-22"
            leftIcon={<Calendar size={17} color={colors.textMuted} />}
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.spentOn?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="notes"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Notes (Optional)"
            placeholder="Add receipt note or details..."
            multiline
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.notes?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="isRecurring"
        render={({ field: { value, onChange } }) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.inputBg,
              borderRadius: 14,
              padding: 14,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Repeat size={18} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
                  Recurring Expense
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  Tag subscriptions, rent, or repeating bills
                </Text>
              </View>
            </View>
            <Switch
              value={value}
              onValueChange={onChange}
              trackColor={{ false: colors.border, true: BRAND_COLORS.emerald500 }}
              thumbColor="#FFFFFF"
            />
          </View>
        )}
      />

      <AppButton
        label={editingExpense ? 'Update Expense' : 'Save Expense'}
        onPress={submitHandler}
        loading={isSubmitting}
        fullWidth
      />
    </BottomSheetModal>
  );
}
