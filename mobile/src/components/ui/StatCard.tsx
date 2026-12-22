import React from 'react';
import { Text, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { useAppTheme } from '@/theme/useAppTheme';

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
  accentColor?: string;
}

export function StatCard({ label, value, subtitle, icon, accentColor }: StatCardProps) {
  const { colors } = useAppTheme();

  return (
    <AppCard style={{ flex: 1 }} padding={14}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <Text
          numberOfLines={1}
          style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted, flex: 1 }}
        >
          {label}
        </Text>
        {icon ? (
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              backgroundColor: accentColor ? `${accentColor}20` : colors.accentSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </View>
        ) : null}
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontSize: 22,
          fontWeight: '800',
          color: colors.textPrimary,
          letterSpacing: -0.4,
        }}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text
          numberOfLines={1}
          style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}
        >
          {subtitle}
        </Text>
      ) : null}
    </AppCard>
  );
}
