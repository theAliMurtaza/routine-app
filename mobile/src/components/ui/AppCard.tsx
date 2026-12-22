import React from 'react';
import { Pressable, View, ViewProps, StyleProp, ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme/useAppTheme';

interface AppCardProps extends ViewProps {
  children: React.ReactNode;
  onPress?: () => void;
  elevated?: boolean;
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

export function AppCard({
  children,
  onPress,
  elevated = false,
  padding = 16,
  style,
  ...rest
}: AppCardProps) {
  const { colors, isDark } = useAppTheme();

  const cardStyle: ViewStyle = {
    backgroundColor: elevated ? colors.cardElevated : colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding,
    ...(isDark
      ? {}
      : {
          shadowColor: '#0F172A',
          shadowOpacity: 0.05,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
        }),
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          cardStyle,
          pressed ? { opacity: 0.92, transform: [{ scale: 0.99 }] } : undefined,
          style,
        ]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[cardStyle, style]} {...rest}>
      {children}
    </View>
  );
}
