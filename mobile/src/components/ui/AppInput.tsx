import React from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import { useAppTheme } from '@/theme/useAppTheme';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function AppInput({
  label,
  error,
  helperText,
  leftIcon,
  rightElement,
  style,
  multiline,
  ...rest
}: AppInputProps) {
  const { colors } = useAppTheme();

  return (
    <View style={{ marginBottom: 14 }}>
      {label ? (
        <Text
          style={{
            fontSize: 13,
            fontWeight: '600',
            color: colors.textSecondary,
            marginBottom: 6,
          }}
        >
          {label}
        </Text>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          backgroundColor: colors.inputBg,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : colors.border,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          minHeight: multiline ? 88 : 48,
          gap: 10,
        }}
      >
        {leftIcon ? <View style={{ marginTop: multiline ? 2 : 0 }}>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          style={[
            {
              flex: 1,
              color: colors.textPrimary,
              fontSize: 15,
              paddingVertical: multiline ? 0 : 12,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
          {...rest}
        />
        {rightElement ? <View>{rightElement}</View> : null}
      </View>

      {error ? (
        <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4, fontWeight: '500' }}>
          {error}
        </Text>
      ) : helperText ? (
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>{helperText}</Text>
      ) : null}
    </View>
  );
}
