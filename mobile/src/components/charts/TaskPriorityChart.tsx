import React from 'react';
import { Text, View } from 'react-native';
import { TaskPriority } from '@/types/task';
import { useAppTheme } from '@/theme/useAppTheme';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface TaskPriorityChartProps {
  counts: Record<TaskPriority, number>;
  total: number;
}

const PRIORITY_ROWS: Array<{ key: TaskPriority; label: string; color: string }> = [
  { key: 'urgent', label: 'Urgent', color: '#EF4444' },
  { key: 'high', label: 'High', color: '#F59E0B' },
  { key: 'medium', label: 'Medium', color: '#10B981' },
  { key: 'low', label: 'Low', color: '#0EA5E9' },
];

export function TaskPriorityChart({ counts, total }: TaskPriorityChartProps) {
  const { colors } = useAppTheme();

  return (
    <View style={{ gap: 12 }}>
      {PRIORITY_ROWS.map((row) => {
        const count = counts[row.key] ?? 0;
        const pct = total > 0 ? (count / total) * 100 : 0;
        return (
          <View key={row.key}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: 6,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>
                {row.label}
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
                {count} ({pct.toFixed(0)}%)
              </Text>
            </View>
            <ProgressBar percentage={pct} color={row.color} height={8} />
          </View>
        );
      })}
    </View>
  );
}
