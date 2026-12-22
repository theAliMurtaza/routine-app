import React from 'react';
import { View } from 'react-native';
import { useAppTheme } from '@/theme/useAppTheme';

interface ProgressBarProps {
  percentage: number;
  color?: string;
  height?: number;
}

export function ProgressBar({ percentage, color, height = 8 }: ProgressBarProps) {
  const { colors, isDark } = useAppTheme();
  const clamped = Math.max(0, Math.min(100, percentage));

  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: isDark ? '#1E2F3A' : '#E2E8F0',
        overflow: 'hidden',
        width: '100%',
      }}
    >
      <View
        style={{
          height: '100%',
          width: `${clamped}%`,
          backgroundColor: color ?? colors.accent,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}
