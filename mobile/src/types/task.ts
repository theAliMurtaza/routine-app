export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'archived';

export interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string | null;
  reminderAt?: string | null;
  completedAt?: string | null;
  localNotificationId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskFormInput {
  title: string;
  description?: string;
  category: string;
  priority: TaskPriority;
  dueDate?: string;
  enableReminder: boolean;
  reminderMinutesBefore?: number;
}
