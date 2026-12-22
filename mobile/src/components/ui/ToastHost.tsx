import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore } from '@/stores/useToastStore';

export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const hideToast = useToastStore((s) => s.hideToast);
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  const stylesByVariant = {
    success: { bg: '#065F46', border: '#10B981', icon: <CheckCircle2 size={18} color="#6EE7B7" /> },
    warning: { bg: '#78350F', border: '#F59E0B', icon: <AlertTriangle size={18} color="#FCD34D" /> },
    error: { bg: '#7F1D1D', border: '#EF4444', icon: <XCircle size={18} color="#FCA5A5" /> },
    info: { bg: '#0C4A6E', border: '#0EA5E9', icon: <Info size={18} color="#7DD3FC" /> },
  }[toast.variant];

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + 10,
        left: 16,
        right: 16,
        zIndex: 999,
      }}
    >
      <Pressable
        onPress={hideToast}
        style={{
          backgroundColor: stylesByVariant.bg,
          borderColor: stylesByVariant.border,
          borderWidth: 1,
          borderRadius: 16,
          paddingHorizontal: 14,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        {stylesByVariant.icon}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>
            {toast.title}
          </Text>
          {toast.subtitle ? (
            <Text style={{ color: '#E2E8F0', fontSize: 12, marginTop: 2 }}>
              {toast.subtitle}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}
