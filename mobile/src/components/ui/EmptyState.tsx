import React from 'react';
import { Text, View } from 'react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { AppButton } from '@/components/ui/AppButton';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors } = useAppTheme();

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 36,
        paddingHorizontal: 24,
      }}
    >
      <View
        style={{
          width: 60,
          height: 60,
          borderRadius: 20,
          backgroundColor: colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        {icon}
      </View>
      <Text
        style={{
          fontSize: 17,
          fontWeight: '700',
          color: colors.textPrimary,
          textAlign: 'center',
          marginBottom: 6,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          fontSize: 14,
          color: colors.textMuted,
          textAlign: 'center',
          lineHeight: 20,
          marginBottom: actionLabel ? 18 : 0,
        }}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} size="sm" />
      ) : null}
    </View>
  );
}
