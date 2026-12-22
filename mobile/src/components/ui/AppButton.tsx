import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  fullWidth = false,
  style,
  testID,
}: AppButtonProps) {
  const { colors, isDark } = useAppTheme();

  const heights: Record<ButtonSize, number> = { sm: 38, md: 48, lg: 54 };
  const fontSizes: Record<ButtonSize, number> = { sm: 13, md: 15, lg: 16 };

  const getColors = () => {
    switch (variant) {
      case 'primary':
        return {
          bg: BRAND_COLORS.emerald500,
          text: '#FFFFFF',
          border: 'transparent',
        };
      case 'secondary':
        return {
          bg: isDark ? '#064E3B' : '#ECFDF5',
          text: isDark ? '#6EE7B7' : '#047857',
          border: isDark ? '#065F46' : '#A7F3D0',
        };
      case 'outline':
        return {
          bg: 'transparent',
          text: colors.textPrimary,
          border: colors.border,
        };
      case 'danger':
        return {
          bg: colors.danger,
          text: '#FFFFFF',
          border: 'transparent',
        };
      case 'ghost':
        return {
          bg: 'transparent',
          text: colors.accent,
          border: 'transparent',
        };
    }
  };

  const palette = getColors();
  const isDisabled = disabled || loading;

  const handlePress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      testID={testID}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        {
          height: heights[size],
          paddingHorizontal: size === 'sm' ? 14 : 18,
          borderRadius: 14,
          backgroundColor: palette.bg,
          borderWidth: palette.border === 'transparent' ? 0 : 1,
          borderColor: palette.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          width: fullWidth ? '100%' : undefined,
          opacity: isDisabled ? 0.55 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {leftIcon ? <View>{leftIcon}</View> : null}
          <Text
            style={{
              color: palette.text,
              fontSize: fontSizes[size],
              fontWeight: '700',
              letterSpacing: 0.1,
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
