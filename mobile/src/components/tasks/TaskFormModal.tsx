import React, { useEffect } from 'react';
import { Switch, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, Calendar } from 'lucide-react-native';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AppInput } from '@/components/ui/AppInput';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { TASK_CATEGORIES } from '@/types/common';
import { TaskFormInput, TaskItem, TaskPriority } from '@/types/task';
import { taskFormSchema } from '@/utils/validation';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { toIsoDate } from '@/utils/date';

interface TaskFormModalProps {
  visible: boolean;
  editingTask?: TaskItem | null;
  onClose: () => void;
  onSubmit: (values: TaskFormInput) => Promise<void>;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

export function TaskFormModal({
  visible,
  editingTask,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const { colors } = useAppTheme();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormInput>({
    resolver: zodResolver(taskFormSchema) as never,
    defaultValues: {
      title: '',
      description: '',
      category: 'Finance',
      priority: 'medium',
      dueDate: toIsoDate(new Date(Date.now() + 86_400_000)),
      enableReminder: true,
      reminderMinutesBefore: 30,
    },
  });

  useEffect(() => {
    if (visible) {
      if (editingTask) {
        reset({
          title: editingTask.title,
          description: editingTask.description ?? '',
          category: editingTask.category,
          priority: editingTask.priority,
          dueDate: editingTask.dueDate ? editingTask.dueDate.slice(0, 10) : '',
          enableReminder: Boolean(editingTask.reminderAt),
          reminderMinutesBefore: 30,
        });
      } else {
        reset({
          title: '',
          description: '',
          category: 'Finance',
          priority: 'medium',
          dueDate: toIsoDate(new Date(Date.now() + 86_400_000)),
          enableReminder: true,
          reminderMinutesBefore: 30,
        });
      }
    }
  }, [visible, editingTask, reset]);

  const submitHandler = handleSubmit(async (data) => {
    await onSubmit(data);
    onClose();
  });

  return (
    <BottomSheetModal
      visible={visible}
      title={editingTask ? 'Edit Task' : 'New Task & Reminder'}
      subtitle="Validated with React Hook Form + Zod"
      onClose={onClose}
    >
      <Controller
        control={control}
        name="title"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Task Title"
            placeholder="e.g., Pay credit card statement"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.title?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Notes (Optional)"
            placeholder="Add reminder context or checklist details..."
            multiline
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.description?.message}
          />
        )}
      />

      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: colors.textSecondary,
          marginBottom: 8,
        }}
      >
        Priority
      </Text>
      <Controller
        control={control}
        name="priority"
        render={({ field: { value, onChange } }) => (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {PRIORITIES.map((p) => (
              <Chip
                key={p}
                label={p.charAt(0).toUpperCase() + p.slice(1)}
                selected={value === p}
                onPress={() => onChange(p)}
              />
            ))}
          </View>
        )}
      />

      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: colors.textSecondary,
          marginBottom: 8,
        }}
      >
        Category
      </Text>
      <Controller
        control={control}
        name="category"
        render={({ field: { value, onChange } }) => (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {TASK_CATEGORIES.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                selected={value === cat}
                onPress={() => onChange(cat)}
              />
            ))}
          </View>
        )}
      />

      <Controller
        control={control}
        name="dueDate"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Deadline (YYYY-MM-DD)"
            placeholder="2026-12-25"
            leftIcon={<Calendar size={17} color={colors.textMuted} />}
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.dueDate?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="enableReminder"
        render={({ field: { value, onChange } }) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.inputBg,
              borderRadius: 14,
              padding: 14,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Bell size={18} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
                  Schedule Reminder Notification
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  Sends local Expo alert 30 min before deadline
                </Text>
              </View>
            </View>
            <Switch
              value={value}
              onValueChange={onChange}
              trackColor={{ false: colors.border, true: BRAND_COLORS.emerald500 }}
              thumbColor="#FFFFFF"
            />
          </View>
        )}
      />

      <AppButton
        label={editingTask ? 'Save Changes' : 'Create Task'}
        onPress={submitHandler}
        loading={isSubmitting}
        fullWidth
      />
    </BottomSheetModal>
  );
}
