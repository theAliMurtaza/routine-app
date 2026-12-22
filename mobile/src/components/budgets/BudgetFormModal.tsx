import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AppInput } from '@/components/ui/AppInput';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { EXPENSE_CATEGORIES } from '@/types/common';
import { BudgetFormInput, BudgetPeriod, BudgetWithUsage } from '@/types/budget';
import { budgetFormSchema } from '@/utils/validation';
import { useAppTheme } from '@/theme/useAppTheme';

interface BudgetFormModalProps {
  visible: boolean;
  editingBudget?: BudgetWithUsage | null;
  defaultThresholdPct: number;
  currency: string;
  onClose: () => void;
  onSubmit: (values: BudgetFormInput) => Promise<void>;
}

const PERIODS: BudgetPeriod[] = ['weekly', 'monthly', 'quarterly', 'yearly'];

export function BudgetFormModal({
  visible,
  editingBudget,
  defaultThresholdPct,
  currency,
  onClose,
  onSubmit,
}: BudgetFormModalProps) {
  const { colors } = useAppTheme();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormInput>({
    resolver: zodResolver(budgetFormSchema) as never,
    defaultValues: {
      name: '',
      category: 'Food & Dining',
      limitAmount: '25000',
      period: 'monthly',
      alertThresholdPct: String(defaultThresholdPct),
    },
  });

  useEffect(() => {
    if (visible) {
      if (editingBudget) {
        reset({
          name: editingBudget.name,
          category: editingBudget.category,
          limitAmount: String(editingBudget.limitAmount),
          period: editingBudget.period,
          alertThresholdPct: String(editingBudget.alertThresholdPct),
        });
      } else {
        reset({
          name: '',
          category: 'Food & Dining',
          limitAmount: '300',
          period: 'monthly',
          alertThresholdPct: String(defaultThresholdPct),
        });
      }
    }
  }, [visible, editingBudget, defaultThresholdPct, reset]);

  const submitHandler = handleSubmit(async (data) => {
    await onSubmit(data);
    onClose();
  });

  return (
    <BottomSheetModal
      visible={visible}
      title={editingBudget ? 'Edit Budget Cap' : 'Create Budget Cap'}
      subtitle="Automatically monitors spending alerts against expenses"
      onClose={onClose}
    >
      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Budget Name"
            placeholder="e.g., Monthly Groceries"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.name?.message}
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
        Expense Category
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

      <Controller
        control={control}
        name="limitAmount"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label={`Spending Limit (${currency})`}
            placeholder="25000"
            keyboardType="decimal-pad"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.limitAmount?.message}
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
        Budget Period
      </Text>
      <Controller
        control={control}
        name="period"
        render={({ field: { value, onChange } }) => (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {PERIODS.map((p) => (
              <Chip
                key={p}
                label={p.charAt(0).toUpperCase() + p.slice(1)}
                selected={value === p}
                onPress={() => onChange(p)}
              />
            ))}
          </View>
        )}
      />

      <Controller
        control={control}
        name="alertThresholdPct"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Warning Alert Threshold (%)"
            placeholder="80"
            keyboardType="number-pad"
            helperText="Triggers a spending alert banner & notification once reached"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.alertThresholdPct?.message}
          />
        )}
      />

      <AppButton
        label={editingBudget ? 'Update Budget' : 'Save Budget'}
        onPress={submitHandler}
        loading={isSubmitting}
        fullWidth
      />
    </BottomSheetModal>
  );
}
