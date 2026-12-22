import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckSquare, Plus, Search } from 'lucide-react-native';
import { useAppTheme } from '@/theme/useAppTheme';
import { BRAND_COLORS } from '@/theme/tokens';
import { useTaskStore } from '@/stores/useTaskStore';
import { useToastStore } from '@/stores/useToastStore';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppInput } from '@/components/ui/AppInput';
import { Chip } from '@/components/ui/Chip';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskFormInput, TaskItem, TaskPriority } from '@/types/task';
import { isOverdue } from '@/utils/date';

type StatusFilter = 'all' | 'open' | 'completed' | 'overdue';
type PriorityFilter = 'all' | TaskPriority;

export default function TasksScreen() {
  const { colors } = useAppTheme();
  const tasks = useTaskStore((s) => s.tasks);
  const addTask = useTaskStore((s) => s.addTask);
  const updateTask = useTaskStore((s) => s.updateTask);
  const toggleTaskStatus = useTaskStore((s) => s.toggleTaskStatus);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const getStats = useTaskStore((s) => s.getStats);
  const showToast = useToastStore((s) => s.showToast);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const stats = useMemo(() => getStats(), [tasks, getStats]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const done = task.status === 'completed';
      if (statusFilter === 'open' && done) return false;
      if (statusFilter === 'completed' && !done) return false;
      if (statusFilter === 'overdue' && !isOverdue(task.dueDate, done)) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${task.title} ${task.description ?? ''} ${task.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const handleOpenCreate = () => {
    setEditingTask(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (task: TaskItem) => {
    setEditingTask(task);
    setModalVisible(true);
  };

  const handleSubmit = async (values: TaskFormInput) => {
    if (editingTask) {
      await updateTask(editingTask.id, values);
      showToast('Task updated', 'success', values.title);
    } else {
      await addTask(values);
      showToast(
        'Task added',
        'success',
        values.enableReminder ? 'Reminder scheduled via Expo Notifications' : values.title
      );
    }
  };

  const handleDelete = (task: TaskItem) => {
    Alert.alert('Delete Task', `Remove "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteTask(task.id);
          showToast('Task deleted', 'info', task.title);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 18, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <ScreenHeader
              title="Tasks & Reminders"
              subtitle="Priorities, deadlines & scheduled alerts"
            />

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              <StatCard
                label="Open"
                value={String(stats.open)}
                subtitle={`${stats.urgentOpen} urgent`}
              />
              <StatCard
                label="Completed"
                value={String(stats.completed)}
                subtitle={`${stats.completionRatePct}% rate`}
              />
              <StatCard
                label="Overdue"
                value={String(stats.overdue)}
                subtitle="Need action"
              />
            </View>

            <AppInput
              placeholder="Search tasks by title, notes, or tag..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<Search size={18} color={colors.textMuted} />}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
            >
              {(['all', 'open', 'completed', 'overdue'] as StatusFilter[]).map((s) => (
                <Chip
                  key={s}
                  label={s.charAt(0).toUpperCase() + s.slice(1)}
                  selected={statusFilter === s}
                  onPress={() => setStatusFilter(s)}
                />
              ))}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 14 }}
            >
              {(['all', 'urgent', 'high', 'medium', 'low'] as PriorityFilter[]).map((p) => (
                <Chip
                  key={p}
                  label={p === 'all' ? 'All Priorities' : p.charAt(0).toUpperCase() + p.slice(1)}
                  selected={priorityFilter === p}
                  onPress={() => setPriorityFilter(p)}
                />
              ))}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            onToggle={(id) => {
              void toggleTaskStatus(id);
              showToast('Task updated', 'success');
            }}
            onEdit={handleOpenEdit}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={<CheckSquare size={28} color={BRAND_COLORS.emerald500} />}
            title="No matching tasks"
            description="Create a task with a deadline and reminder notification to stay ahead of bills and routines."
            actionLabel="Create Task"
            onAction={handleOpenCreate}
          />
        }
      />

      <Pressable
        onPress={handleOpenCreate}
        accessibilityLabel="Add Task"
        style={{
          position: 'absolute',
          right: 20,
          bottom: 22,
          width: 58,
          height: 58,
          borderRadius: 20,
          backgroundColor: BRAND_COLORS.emerald500,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#047857',
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Plus size={26} color="#FFFFFF" />
      </Pressable>

      <TaskFormModal
        visible={modalVisible}
        editingTask={editingTask}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
      />
    </SafeAreaView>
  );
}
