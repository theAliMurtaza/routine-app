import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Lock, Mail, Wallet } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { AppButton } from '@/components/ui/AppButton';
import { LoginFormValues, loginSchema } from '@/modules/auth/validation';
import { useAuthStore } from '@/modules/auth/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';

export default function LoginScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const login = useAuthStore((s) => s.login);
  const continueOfflineLocal = useAuthStore((s) => s.continueOfflineLocal);
  const serverError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const showToast = useToastStore((s) => s.showToast);

  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema) as never,
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    clearError();
    try {
      await login(values.email, values.password);
      showToast('Welcome back!', 'success', 'Signed in securely');
      router.replace('/(tabs)');
    } catch {
      // Error message is displayed via serverError banner
    }
  });

  const handleOfflinePreview = () => {
    continueOfflineLocal();
    showToast('Offline local mode active', 'info', 'Sign in anytime from Settings');
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40, flexGrow: 1, justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={['#064E3B', '#047857', '#10B981']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 24, padding: 24, marginBottom: 20 }}
          >
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.18)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <Wallet size={26} color="#FFFFFF" />
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '900', letterSpacing: -0.5 }}>
              Welcome back
            </Text>
            <Text style={{ color: '#D1FAE5', fontSize: 14, marginTop: 4, lineHeight: 20 }}>
              Sign in to sync your expenses, budgets, and scheduled reminders across devices.
            </Text>
          </LinearGradient>

          <AppCard padding={20} style={{ marginBottom: 16 }}>
            {serverError ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#FEF2F2',
                  borderColor: isDark ? 'rgba(248,113,113,0.4)' : '#FECACA',
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 16,
                }}
              >
                <AlertCircle size={18} color={colors.danger} />
                <Text style={{ flex: 1, fontSize: 13, color: colors.danger, fontWeight: '600' }}>
                  {serverError}
                </Text>
              </View>
            ) : null}

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Email Address"
                  placeholder="you@spendflow.app"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  leftIcon={<Mail size={18} color={colors.textMuted} />}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={(text) => {
                    if (serverError) clearError();
                    onChange(text);
                  }}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Password"
                  placeholder="Enter your password"
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  leftIcon={<Lock size={18} color={colors.textMuted} />}
                  rightElement={
                    <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
                      {showPassword ? (
                        <EyeOff size={18} color={colors.textMuted} />
                      ) : (
                        <Eye size={18} color={colors.textMuted} />
                      )}
                    </Pressable>
                  }
                  value={value}
                  onBlur={onBlur}
                  onChangeText={(text) => {
                    if (serverError) clearError();
                    onChange(text);
                  }}
                  error={errors.password?.message}
                />
              )}
            />

            <AppButton
              label="Sign In"
              onPress={onSubmit}
              loading={isSubmitting}
              fullWidth
              style={{ marginTop: 6 }}
            />
          </AppCard>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 14, color: colors.textSecondary }}>
              Don&apos;t have an account?
            </Text>
            <Pressable
              onPress={() => {
                clearError();
                router.push('/(auth)/register');
              }}
              hitSlop={8}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: BRAND_COLORS.emerald500 }}>
                Create account
              </Text>
            </Pressable>
          </View>

          <AppButton
            label="Continue in Offline Local Mode"
            variant="ghost"
            size="sm"
            onPress={handleOfflinePreview}
            fullWidth
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
