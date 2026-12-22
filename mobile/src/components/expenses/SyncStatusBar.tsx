import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { CloudCheck, CloudOff, RefreshCw } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';

interface SyncStatusBarProps {
  pendingCount: number;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  onSyncNow: () => void;
}

export function SyncStatusBar({
  pendingCount,
  isSyncing,
  lastSyncedAt,
  onSyncNow,
}: SyncStatusBarProps) {
  const { colors, isDark } = useAppTheme();
  const hasPending = pendingCount > 0;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: hasPending
          ? isDark
            ? 'rgba(245,158,11,0.14)'
            : '#FFFBEB'
          : isDark
            ? 'rgba(16,185,129,0.14)'
            : '#ECFDF5',
        borderWidth: 1,
        borderColor: hasPending
          ? isDark
            ? 'rgba(251,191,36,0.35)'
            : '#FDE68A'
          : isDark
            ? 'rgba(52,211,153,0.35)'
            : '#A7F3D0',
        borderRadius: 14,
        paddingHorizontal: 13,
        paddingVertical: 10,
        marginBottom: 14,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
        {hasPending ? (
          <CloudOff size={17} color={colors.warning} />
        ) : (
          <CloudCheck size={17} color={BRAND_COLORS.emerald500} />
        )}
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: hasPending ? colors.warning : BRAND_COLORS.emerald600,
            }}
          >
            {isSyncing
              ? 'Syncing with server...'
              : hasPending
                ? `${pendingCount} change${pendingCount === 1 ? '' : 's'} pending offline sync`
                : 'All expenses synced (SQLite)'}
          </Text>
          {lastSyncedAt && !isSyncing ? (
            <Text style={{ fontSize: 11, color: colors.textMuted }}>
              Last synced {new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          ) : null}
        </View>
      </View>

      <Pressable
        onPress={onSyncNow}
        disabled={isSyncing}
        hitSlop={8}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 10,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        {isSyncing ? (
          <ActivityIndicator size="small" color={BRAND_COLORS.emerald500} />
        ) : (
          <RefreshCw size={13} color={BRAND_COLORS.emerald500} />
        )}
        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
          Sync
        </Text>
      </Pressable>
    </View>
  );
}
