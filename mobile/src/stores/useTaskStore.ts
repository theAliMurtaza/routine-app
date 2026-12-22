import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { TaskFormInput, TaskItem, TaskPriority, TaskStatus } from '@/types/task';
import { apiRequest } from '@/services/apiClient';
import {
  cancelLocalReminder,
  NOTIFICATION_CHANNELS,
  scheduleLocalReminder,
} from '@/services/notificationService';
import { hoursFromNowIso } from '@/utils/date';

function buildInitialTasks(): TaskItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'task-seed-1',
      title: 'Pay quarterly fiber & electricity bill',
      description: 'Confirm auto-debit amount matches invoice #8821',
      category: 'Bills',
      priority: 'urgent',
      status: 'todo',
      dueDate: hoursFromNowIso(6),
      reminderAt: hoursFromNowIso(5),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-2',
      title: 'Review monthly Food & Dining budget',
      description: 'Compare grocery spend vs restaurant outings before month-end',
      category: 'Finance',
      priority: 'high',
      status: 'in_progress',
      dueDate: hoursFromNowIso(28),
      reminderAt: hoursFromNowIso(24),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-3',
      title: 'Cancel unused streaming trial',
      description: 'Avoid recurring renewal fee on Friday',
      category: 'Finance',
      priority: 'medium',
      status: 'todo',
      dueDate: hoursFromNowIso(72),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-4',
      title: 'Book annual health checkup',
      description: 'Schedule morning slot with primary physician',
      category: 'Health',
      priority: 'low',
      status: 'completed',
      dueDate: hoursFromNowIso(-12),
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-5',
      title: 'Prepare freelance tax receipt folder',
      description: 'Organize Q4 invoices and software receipts',
      category: 'Work',
      priority: 'high',
      status: 'todo',
      dueDate: hoursFromNowIso(110),
      createdAt: now,
      updatedAt: now,
    },
  ];
}

interface TaskState {
  tasks: TaskItem[];
  isSyncing: boolean;
  lastError: string | null;

  fetchTasksFromServer: () => Promise<void>;
  addTask: (input: TaskFormInput) => Promise<TaskItem>;
  updateTask: (id: string, input: Partial<TaskFormInput> & { status?: TaskStatus }) => Promise<void>;
  toggleTaskStatus: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  getStats: () => {
    total: number;
    completed: number;
    open: number;
    urgentOpen: number;
    overdue: number;
    completionRatePct: number;
    byPriority: Record<TaskPriority, number>;
  };
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: buildInitialTasks(),
      isSyncing: false,
      lastError: null,

      fetchTasksFromServer: async () => {
        set({ isSyncing: true, lastError: null });
        try {
          const resp = await apiRequest<{
            items: Array<{
              id: string;
              title: string;
              description?: string | null;
              category: string;
              priority: TaskPriority;
              status: TaskStatus;
              due_date?: string | null;
              reminder_at?: string | null;
              completed_at?: string | null;
              local_notification_id?: string | null;
              created_at: string;
              updated_at: string;
            }>;
          }>('/tasks?limit=100');

          if (resp?.items && resp.items.length > 0) {
            set({
              tasks: resp.items.map((t) => ({
                id: t.id,
                title: t.title,
                description: t.description,
                category: t.category,
                priority: t.priority,
                status: t.status,
                dueDate: t.due_date,
                reminderAt: t.reminder_at,
                completedAt: t.completed_at,
                localNotificationId: t.local_notification_id,
                createdAt: t.created_at,
                updatedAt: t.updated_at,
              })),
            });
          }
        } catch {
          // Gracefully keep local persisted tasks when API server is offline
        } finally {
          set({ isSyncing: false });
        }
      },

      addTask: async (input) => {
        const nowIso = new Date().toISOString();
        const dueIso = input.dueDate
          ? input.dueDate.includes('T')
            ? input.dueDate
            : `${input.dueDate}T18:00:00.000Z`
          : null;

        let localNotificationId: string | null = null;
        let reminderAt: string | null = null;

        if (input.enableReminder) {
          const minutesBefore = input.reminderMinutesBefore ?? 30;
          const baseTime = dueIso ? new Date(dueIso).getTime() : Date.now() + 3_600_000;
          const trigger = new Date(Math.max(baseTime - minutesBefore * 60_000, Date.now() + 15_000));
          reminderAt = trigger.toISOString();
          localNotificationId = await scheduleLocalReminder({
            title: `Reminder: ${input.title}`,
            body: input.description || `Priority: ${input.priority.toUpperCase()} • ${input.category}`,
            triggerDate: trigger,
            channelId: NOTIFICATION_CHANNELS.TASK_REMINDERS,
          });
        }

        const localTask: TaskItem = {
          id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: input.title.trim(),
          description: input.description?.trim() || null,
          category: input.category,
          priority: input.priority,
          status: 'todo',
          dueDate: dueIso,
          reminderAt,
          completedAt: null,
          localNotificationId,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        set((state) => ({ tasks: [localTask, ...state.tasks] }));

        try {
          const created = await apiRequest<{ id: string }>('/tasks', {
            method: 'POST',
            body: JSON.stringify({
              title: localTask.title,
              description: localTask.description,
              category: localTask.category,
              priority: localTask.priority,
              status: localTask.status,
              due_date: localTask.dueDate,
              reminder_at: localTask.reminderAt,
              local_notification_id: localTask.localNotificationId,
            }),
          });
          if (created?.id) {
            set((state) => ({
              tasks: state.tasks.map((t) =>
                t.id === localTask.id ? { ...t, id: created.id } : t
              ),
            }));
            return { ...localTask, id: created.id };
          }
        } catch {
          // Keep optimistic local task when server is unreachable
        }

        return localTask;
      },

      updateTask: async (id, input) => {
        const existing = get().tasks.find((t) => t.id === id);
        if (!existing) return;

        let localNotificationId = existing.localNotificationId ?? null;
        let reminderAt = existing.reminderAt ?? null;
        const nextDue =
          input.dueDate !== undefined
            ? input.dueDate
              ? input.dueDate.includes('T')
                ? input.dueDate
                : `${input.dueDate}T18:00:00.000Z`
              : null
            : existing.dueDate;

        if (input.enableReminder !== undefined) {
          await cancelLocalReminder(localNotificationId);
          if (input.enableReminder) {
            const minutesBefore = input.reminderMinutesBefore ?? 30;
            const baseTime = nextDue ? new Date(nextDue).getTime() : Date.now() + 3_600_000;
            const trigger = new Date(
              Math.max(baseTime - minutesBefore * 60_000, Date.now() + 15_000)
            );
            reminderAt = trigger.toISOString();
            localNotificationId = await scheduleLocalReminder({
              title: `Reminder: ${input.title ?? existing.title}`,
              body: input.description ?? existing.description ?? existing.category,
              triggerDate: trigger,
              channelId: NOTIFICATION_CHANNELS.TASK_REMINDERS,
            });
          } else {
            localNotificationId = null;
            reminderAt = null;
          }
        }

        const updated: TaskItem = {
          ...existing,
          title: input.title !== undefined ? input.title.trim() : existing.title,
          description:
            input.description !== undefined
              ? input.description.trim() || null
              : existing.description,
          category: input.category ?? existing.category,
          priority: input.priority ?? existing.priority,
          status: input.status ?? existing.status,
          dueDate: nextDue,
          reminderAt,
          localNotificationId,
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? updated : t)),
        }));

        try {
          await apiRequest(`/tasks/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title: updated.title,
              description: updated.description,
              category: updated.category,
              priority: updated.priority,
              status: updated.status,
              due_date: updated.dueDate,
              reminder_at: updated.reminderAt,
              local_notification_id: updated.localNotificationId,
            }),
          });
        } catch {
          // Local update persists even offline
        }
      },

      toggleTaskStatus: async (id) => {
        const target = get().tasks.find((t) => t.id === id);
        if (!target) return;

        const isNowDone = target.status !== 'completed';
        if (isNowDone && target.localNotificationId) {
          await cancelLocalReminder(target.localNotificationId);
        }

        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status: isNowDone ? 'completed' : 'todo',
                  completedAt: isNowDone ? new Date().toISOString() : null,
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
        }));

        try {
          await apiRequest(`/tasks/${id}/toggle`, { method: 'POST' });
        } catch {
          // Offline friendly
        }
      },

      deleteTask: async (id) => {
        const target = get().tasks.find((t) => t.id === id);
        if (target?.localNotificationId) {
          await cancelLocalReminder(target.localNotificationId);
        }

        set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) }));

        try {
          await apiRequest(`/tasks/${id}`, { method: 'DELETE' });
        } catch {
          // Offline friendly
        }
      },

      getStats: () => {
        const tasks = get().tasks;
        const total = tasks.length;
        const completed = tasks.filter((t) => t.status === 'completed').length;
        const open = total - completed;
        const nowMs = Date.now();
        const overdue = tasks.filter(
          (t) =>
            t.status !== 'completed' &&
            t.dueDate &&
            new Date(t.dueDate).getTime() < nowMs
        ).length;
        const urgentOpen = tasks.filter(
          (t) => t.status !== 'completed' && t.priority === 'urgent'
        ).length;
        const completionRatePct =
          total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0;

        const byPriority: Record<TaskPriority, number> = {
          low: tasks.filter((t) => t.priority === 'low').length,
          medium: tasks.filter((t) => t.priority === 'medium').length,
          high: tasks.filter((t) => t.priority === 'high').length,
          urgent: tasks.filter((t) => t.priority === 'urgent').length,
        };

        return {
          total,
          completed,
          open,
          urgentOpen,
          overdue,
          completionRatePct,
          byPriority,
        };
      },
    }),
    {
      name: 'spendflow-tasks-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ tasks: state.tasks }),
    }
  )
);
