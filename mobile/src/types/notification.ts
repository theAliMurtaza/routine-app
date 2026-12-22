export interface ScheduledReminderRecord {
  id: string;
  notificationId?: string | null;
  title: string;
  body: string;
  triggerAt: string;
  channel: 'task_reminders' | 'budget_alerts' | 'general';
  referenceId?: string;
  active: boolean;
}

export interface PushRegistrationState {
  permissionStatus: 'unknown' | 'granted' | 'denied';
  expoPushToken: string | null;
  fcmDeviceToken: string | null;
  lastSyncedAt: string | null;
}
