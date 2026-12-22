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
import { AlertCircle, Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { AppButton } from '@/components/ui/AppButton';
import { RegisterFormValues, registerSchema } from '@/modules/auth/validation';
import { useAuthStore } from '@/modules/auth/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';

export default function RegisterScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const registerAccount = useAuthStore((s) => s.register);
  const serverError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const showToast = useToastStore((s) => s.showToast);

  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema) as never,
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    clearError();
    try {
      await registerAccount(values.fullName, values.email, values.password);
      showToast('Account created!', 'success', 'Welcome to SpendFlow');
      router.replace('/(tabs)');
    } catch {
      // Server error shown in banner
    }
  });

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
            style={{ borderRadius: 24, padding: 22, marginBottom: 18 }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 15,
                backgroundColor: 'rgba(255,255,255,0.18)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <UserPlus size={24} color="#FFFFFF" />
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '900', letterSpacing: -0.4 }}>
              Create your account
            </Text>
            <Text style={{ color: '#D1FAE5', fontSize: 13.5, marginTop: 4, lineHeight: 20 }}>
              Track expenses offline with SQLite, set budget alerts, and never miss a bill reminder.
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
              name="fullName"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Full Name"
                  placeholder="Alex Morgan"
                  autoCapitalize="words"
                  leftIcon={<User size={18} color={colors.textMuted} />}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.fullName?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Email Address"
                  placeholder="alex@spendflow.app"
                  autoCapitalize="none"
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
                  placeholder="Min 8 chars, upper, lower & number"
                  secureTextEntry={!showPassword}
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
                  onChangeText={onChange}
                  error={errors.password?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Confirm Password"
                  placeholder="Re-enter your password"
                  secureTextEntry={!showPassword}
                  leftIcon={<Lock size={18} color={colors.textMuted} />}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.confirmPassword?.message}
                />
              )}
            />

            <AppButton
              label="Create Account"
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
            }}
          >
            <Text style={{ fontSize: 14, color: colors.textSecondary }}>
              Already have an account?
            </Text>
            <Pressable
              onPress={() => {
                clearError();
                router.back();
              }}
              hitSlop={8}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: BRAND_COLORS.emerald500 }}>
                Sign in
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
