import React from 'react';
import { Text, View } from 'react-native';
import { useAppTheme } from '@/theme/useAppTheme';

export type BadgeTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
}

export function Badge({ label, tone = 'emerald', size = 'sm' }: BadgeProps) {
  const { isDark } = useAppTheme();

  const palette: Record<BadgeTone, { bg: string; text: string }> = {
    emerald: {
      bg: isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
      text: isDark ? '#6EE7B7' : '#047857',
    },
    amber: {
      bg: isDark ? 'rgba(245,158,11,0.22)' : '#FEF3C7',
      text: isDark ? '#FCD34D' : '#B45309',
    },
    rose: {
      bg: isDark ? 'rgba(239,68,68,0.22)' : '#FEE2E2',
      text: isDark ? '#FCA5A5' : '#B91C1C',
    },
    sky: {
      bg: isDark ? 'rgba(14,165,233,0.2)' : '#E0F2FE',
      text: isDark ? '#7DD3FC' : '#0369A1',
    },
    violet: {
      bg: isDark ? 'rgba(139,92,246,0.2)' : '#EDE9FE',
      text: isDark ? '#C4B5FD' : '#6D28D9',
    },
    neutral: {
      bg: isDark ? 'rgba(148,163,184,0.18)' : '#F1F5F9',
      text: isDark ? '#CBD5E1' : '#475569',
    },
  };

  const p = palette[tone];

  return (
    <View
      style={{
        backgroundColor: p.bg,
        paddingHorizontal: size === 'sm' ? 9 : 12,
        paddingVertical: size === 'sm' ? 3 : 5,
        borderRadius: 999,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          color: p.text,
          fontSize: size === 'sm' ? 11 : 12,
          fontWeight: '700',
          letterSpacing: 0.2,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
