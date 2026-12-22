import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Compass } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { AppButton } from '@/components/ui/AppButton';

export default function NotFoundScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Compass size={48} color={BRAND_COLORS.emerald500} />
      <Text
        style={{
          fontSize: 22,
          fontWeight: '800',
          color: colors.textPrimary,
          marginTop: 14,
          marginBottom: 6,
        }}
      >
        Screen Not Found
      </Text>
      <Text
        style={{
          fontSize: 14,
          color: colors.textMuted,
          textAlign: 'center',
          marginBottom: 22,
        }}
      >
        The route you navigated to does not exist in SpendFlow.
      </Text>
      <AppButton label="Return to Dashboard" onPress={() => router.replace('/(tabs)')} />
    </View>
  );
}
