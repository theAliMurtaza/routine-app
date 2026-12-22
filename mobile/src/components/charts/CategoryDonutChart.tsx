import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { CategorySpendSummary } from '@/modules/expenses/types';
import { useAppTheme } from '@/theme/useAppTheme';
import { CHART_PALETTE } from '@/theme/tokens';
import { formatCurrency } from '@/utils/currency';

interface CategoryDonutChartProps {
  categories: CategorySpendSummary[];
  totalSpent: number;
  currency: string;
}

export function CategoryDonutChart({
  categories,
  totalSpent,
  currency,
}: CategoryDonutChartProps) {
  const { colors } = useAppTheme();

  const pieData = useMemo(
    () =>
      categories.map((cat, idx) => ({
        value: cat.totalAmount,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
        text: `${Math.round(cat.percentage)}%`,
      })),
    [categories]
  );

  if (categories.length === 0) {
    return (
      <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 20 }}>
        No spending data in this period.
      </Text>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <PieChart
        data={pieData}
        donut
        radius={74}
        innerRadius={48}
        innerCircleColor={colors.card}
        focusOnPress
        centerLabelComponent={() => (
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600' }}>
              Total
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: 15,
                fontWeight: '800',
                color: colors.textPrimary,
                maxWidth: 86,
              }}
            >
              {formatCurrency(totalSpent, currency, { compact: true })}
            </Text>
          </View>
        )}
      />

      <View style={{ flex: 1, gap: 8 }}>
        {categories.slice(0, 5).map((cat, idx) => (
          <View
            key={cat.category}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                }}
              />
              <Text
                numberOfLines={1}
                style={{ fontSize: 13, color: colors.textSecondary, fontWeight: '600', flex: 1 }}
              >
                {cat.category}
              </Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {cat.percentage.toFixed(0)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
