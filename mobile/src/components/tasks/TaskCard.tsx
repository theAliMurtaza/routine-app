import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bell, Calendar, CheckCircle2, Circle, Pencil, Trash2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { TaskItem, TaskPriority } from '@/types/task';
import { AppCard } from '@/components/ui/AppCard';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatRelativeDeadline, isOverdue } from '@/utils/date';

interface TaskCardProps {
  task: TaskItem;
  onToggle: (id: string) => void;
  onEdit?: (task: TaskItem) => void;
  onDelete?: (task: TaskItem) => void;
  compact?: boolean;
}

const PRIORITY_TONE: Record<TaskPriority, BadgeTone> = {
  low: 'sky',
  medium: 'emerald',
  high: 'amber',
  urgent: 'rose',
};

export function TaskCard({
  task,
  onToggle,
  onEdit,
  onDelete,
  compact = false,
}: TaskCardProps) {
  const { colors } = useAppTheme();
  const isCompleted = task.status === 'completed';
  const overdue = isOverdue(task.dueDate, isCompleted);

  return (
    <AppCard padding={compact ? 12 : 15} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onToggle(task.id);
          }}
          hitSlop={10}
          style={{ marginTop: 2 }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted }}
        >
          {isCompleted ? (
            <CheckCircle2 size={22} color={colors.accent} />
          ) : (
            <Circle size={22} color={overdue ? colors.danger : colors.textMuted} />
          )}
        </Pressable>

        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <Text
              numberOfLines={compact ? 1 : 2}
              style={{
                flex: 1,
                fontSize: 15,
                fontWeight: '700',
                color: isCompleted ? colors.textMuted : colors.textPrimary,
                textDecorationLine: isCompleted ? 'line-through' : 'none',
              }}
            >
              {task.title}
            </Text>
            <Badge
              label={task.priority.toUpperCase()}
              tone={PRIORITY_TONE[task.priority]}
            />
          </View>

          {!compact && task.description ? (
            <Text
              numberOfLines={2}
              style={{
                fontSize: 13,
                color: colors.textSecondary,
                marginTop: 4,
                lineHeight: 18,
              }}
            >
              {task.description}
            </Text>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 10,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Badge label={task.category} tone="neutral" />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Calendar size={13} color={overdue ? colors.danger : colors.textMuted} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: overdue ? '700' : '500',
                    color: overdue ? colors.danger : colors.textMuted,
                  }}
                >
                  {formatRelativeDeadline(task.dueDate)}
                </Text>
              </View>
              {task.reminderAt && !isCompleted ? (
                <Bell size={13} color={colors.accent} />
              ) : null}
            </View>

            {!compact && (onEdit || onDelete) ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {onEdit ? (
                  <Pressable onPress={() => onEdit(task)} hitSlop={8}>
                    <Pencil size={16} color={colors.textMuted} />
                  </Pressable>
                ) : null}
                {onDelete ? (
                  <Pressable onPress={() => onDelete(task)} hitSlop={8}>
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </AppCard>
  );
}
