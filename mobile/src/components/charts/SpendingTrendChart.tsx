import React, { useMemo } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { DailySpendPoint } from '@/modules/expenses/types';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { formatCurrency } from '@/utils/currency';

interface SpendingTrendChartProps {
  data: DailySpendPoint[];
  currency: string;
}

export function SpendingTrendChart({ data, currency }: SpendingTrendChartProps) {
  const { colors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();

  const maxVal = useMemo(() => {
    const highest = Math.max(...data.map((d) => d.totalAmount), 50);
    return Math.ceil(highest / 50) * 50;
  }, [data]);

  const barData = useMemo(
    () =>
      data.map((point) => {
        const isHighest = point.totalAmount === Math.max(...data.map((d) => d.totalAmount));
        return {
          value: point.totalAmount,
          label: point.label,
          frontColor: isHighest ? BRAND_COLORS.emerald500 : isDark ? '#0D9488' : '#6EE7B7',
          topLabelComponent: () =>
            point.totalAmount > 0 ? (
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '600',
                  color: colors.textMuted,
                  marginBottom: 4,
                }}
              >
                {Math.round(point.totalAmount)}
              </Text>
            ) : null,
        };
      }),
    [data, isDark, colors.textMuted]
  );

  const chartWidth = Math.max(width - 104, 220);

  return (
    <View>
      <BarChart
        data={barData}
        width={chartWidth}
        height={170}
        barWidth={24}
        spacing={Math.max((chartWidth - data.length * 24) / Math.max(data.length, 1), 12)}
        barBorderTopLeftRadius={8}
        barBorderTopRightRadius={8}
        noOfSections={4}
        maxValue={maxVal}
        yAxisThickness={0}
        xAxisThickness={1}
        xAxisColor={colors.border}
        rulesColor={colors.border}
        rulesType="dashed"
        yAxisTextStyle={{ color: colors.textMuted, fontSize: 11 }}
        xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: 11, fontWeight: '600' }}
        isAnimated
        animationDuration={500}
        renderTooltip={(item: { value: number }) => (
          <View
            style={{
              backgroundColor: BRAND_COLORS.emerald900,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 10,
              marginBottom: 6,
            }}
          >
            <Text style={{ color: '#ECFDF5', fontSize: 12, fontWeight: '700' }}>
              {formatCurrency(item.value, currency)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}
