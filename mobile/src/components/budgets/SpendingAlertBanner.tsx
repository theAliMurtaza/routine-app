import React from 'react';
import { Text, View } from 'react-native';
import { AlertTriangle, ShieldAlert } from 'lucide-react-native';
import { SpendingAlert } from '@/types/budget';
import { useAppTheme } from '@/theme/useAppTheme';

interface SpendingAlertBannerProps {
  alert: SpendingAlert;
}

export function SpendingAlertBanner({ alert }: SpendingAlertBannerProps) {
  const { isDark } = useAppTheme();
  const isCritical = alert.severity === 'critical';

  const bg = isCritical
    ? isDark
      ? 'rgba(239,68,68,0.16)'
      : '#FEF2F2'
    : isDark
      ? 'rgba(245,158,11,0.16)'
      : '#FFFBEB';

  const border = isCritical
    ? isDark
      ? 'rgba(248,113,113,0.4)'
      : '#FECACA'
    : isDark
      ? 'rgba(251,191,36,0.4)'
      : '#FDE68A';

  const titleColor = isCritical
    ? isDark
      ? '#FCA5A5'
      : '#991B1B'
    : isDark
      ? '#FCD34D'
      : '#92400E';

  return (
    <View
      style={{
        backgroundColor: bg,
        borderColor: border,
        borderWidth: 1,
        borderRadius: 16,
        padding: 13,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        marginBottom: 10,
      }}
    >
      {isCritical ? (
        <ShieldAlert size={20} color={isDark ? '#F87171' : '#DC2626'} />
      ) : (
        <AlertTriangle size={20} color={isDark ? '#FBBF24' : '#D97706'} />
      )}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: titleColor }}>
          {isCritical ? 'Budget Limit Exceeded' : 'Spending Threshold Reached'}
        </Text>
        <Text
          style={{
            fontSize: 12.5,
            color: titleColor,
            opacity: 0.9,
            marginTop: 2,
            lineHeight: 18,
          }}
        >
          {alert.message}
        </Text>
      </View>
    </View>
  );
}
