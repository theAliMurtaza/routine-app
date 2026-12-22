import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/modules/auth/useAuthStore';

export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return <Redirect href={isAuthenticated ? '/(tabs)' : '/(auth)/login'} />;
}
