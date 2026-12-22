import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { apiRequest } from '@/services/apiClient';
import { PushRegistrationState } from '@/types/notification';

export const NOTIFICATION_CHANNELS = {
  TASK_REMINDERS: 'task_reminders',
  BUDGET_ALERTS: 'budget_alerts',
  GENERAL: 'general',
} as const;

/**
 * Configure foreground notification presentation globally.
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Set up Android notification channels with emerald LED accents and importance levels.
 */
export async function setupAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.TASK_REMINDERS, {
    name: 'Task Reminders',
    description: 'Scheduled alerts for upcoming task deadlines',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#10B981',
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.BUDGET_ALERTS, {
    name: 'Budget & Spending Alerts',
    description: 'Notifications when category spending approaches or exceeds budget caps',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 300, 150, 300],
    lightColor: '#F59E0B',
  });
}

/**
 * Request notification permissions and retrieve Expo + native FCM device tokens.
 */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationState> {
  await setupAndroidNotificationChannels();

  const existing = await Notifications.getPermissionsAsync();
  let finalStatus = existing.status;

  if (finalStatus !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }

  if (finalStatus !== 'granted') {
    return {
      permissionStatus: 'denied',
      expoPushToken: null,
      fcmDeviceToken: null,
      lastSyncedAt: null,
    };
  }

  let expoPushToken: string | null = null;
  let fcmDeviceToken: string | null = null;

  if (Device.isDevice) {
    try {
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId;
      if (projectId && projectId !== 'replace-with-eas-project-id') {
        const tokenResp = await Notifications.getExpoPushTokenAsync({ projectId });
        expoPushToken = tokenResp.data;
      }
    } catch {
      expoPushToken = null;
    }

    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      fcmDeviceToken =
        typeof deviceToken.data === 'string'
          ? deviceToken.data
          : JSON.stringify(deviceToken.data);
    } catch {
      fcmDeviceToken = null;
    }
  }

  const tokenToSync = fcmDeviceToken ?? expoPushToken;
  let lastSyncedAt: string | null = null;
  if (tokenToSync) {
    try {
      await apiRequest('/notifications/devices', {
        method: 'POST',
        body: JSON.stringify({
          token: tokenToSync,
          provider: fcmDeviceToken ? 'fcm' : 'expo',
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          device_name: Device.modelName ?? 'SpendFlow Mobile Device',
        }),
      });
      lastSyncedAt = new Date().toISOString();
    } catch {
      // Backend may be offline during local development; local reminders still work.
    }
  }

  return {
    permissionStatus: 'granted',
    expoPushToken,
    fcmDeviceToken,
    lastSyncedAt,
  };
}

/**
 * Schedule a local reminder notification tied to a task deadline or budget alert.
 */
export async function scheduleLocalReminder(params: {
  title: string;
  body: string;
  triggerDate: Date;
  channelId?: string;
  data?: Record<string, unknown>;
}): Promise<string | null> {
  try {
    const now = Date.now();
    const targetMs = params.triggerDate.getTime();
    const triggerDate = targetMs > now + 5000 ? params.triggerDate : new Date(now + 10_000);

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
        data: params.data ?? {},
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId:
          Platform.OS === 'android'
            ? params.channelId ?? NOTIFICATION_CHANNELS.TASK_REMINDERS
            : undefined,
      },
    });
    return id;
  } catch {
    return null;
  }
}

export async function cancelLocalReminder(notificationId?: string | null): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if already fired or dismissed
  }
}

export async function triggerImmediateAlertNotification(
  title: string,
  body: string
): Promise<string | null> {
  return scheduleLocalReminder({
    title,
    body,
    triggerDate: new Date(Date.now() + 2000),
    channelId: NOTIFICATION_CHANNELS.BUDGET_ALERTS,
  });
}
