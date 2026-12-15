// Talks to the system about the alarm: channel, permissions, scheduling,
// cancelling and reading back. The phone's scheduled notifications are the only
// record of the alarm (see design.md).
import * as Notifications from 'expo-notifications';
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import { fireAt, formatHHMM, ScheduledAlarm } from './alarm';

/** Android freezes a channel's sound when it is created: bump the version
 *  if alarm.wav changes. */
const CHANNEL_ID = 'bomb-alarm-v1';
const ALARM_KIND = 'bomb-alarm';

type AlarmData = { kind: typeof ALARM_KIND; alarmAt: number };

function alarmData(data: unknown): AlarmData | null {
  const d = data as Partial<AlarmData> | null | undefined;
  return d?.kind === ALARM_KIND && typeof d.alarmAt === 'number' ? (d as AlarmData) : null;
}

/** Call once at startup. */
export function configureAlarmNotifications(): void {
  // Show the banner and play the alarm sound with the app in the foreground too.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Alarm',
    description: 'The bomb going off at the alarm time',
    importance: AndroidImportance.MAX,
    sound: 'alarm.wav',
    audioAttributes: {
      usage: AndroidAudioUsage.ALARM,
      contentType: AndroidAudioContentType.SONIFICATION,
    },
    enableVibrate: true,
    vibrationPattern: [0, 800, 400, 800],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  }).catch(() => {
    // Not available on this platform; scheduling will report problems.
  });
}

/**
 * Asks for what the alarm needs. Returns false when notifications are denied,
 * in which case no alarm may be set. Exact alarms are asked for but not
 * required: without them Android delivers the alarm at an approximate time.
 */
export async function ensureAlarmPermissions(): Promise<boolean> {
  let notif = await Notifications.getPermissionsAsync();
  if (!notif.granted && notif.canAskAgain) notif = await Notifications.requestPermissionsAsync();
  if (!notif.granted) return false;

  try {
    const exact = await Notifications.getExactAlarmPermissionsAsync();
    if (!exact.granted && exact.canAskAgain) await Notifications.requestExactAlarmPermissionsAsync();
  } catch {
    // Older Android or a platform without exact alarms: carry on.
  }
  return true;
}

/** Schedules the one alarm, replacing any earlier one. */
export async function scheduleAlarm(alarmAt: number): Promise<ScheduledAlarm> {
  // The app schedules nothing else, so clearing everything is safe.
  await Notifications.cancelAllScheduledNotificationsAsync();
  const data: AlarmData = { kind: ALARM_KIND, alarmAt };
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'C4 Timer',
      body: `Alarm ${formatHHMM(alarmAt)}: the bomb is going off`,
      sound: 'alarm.wav',
      priority: Notifications.AndroidNotificationPriority.MAX,
      data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt(alarmAt),
      channelId: CHANNEL_ID,
      delivery: 'alarmClock',
    },
  });
  return { id, alarmAt };
}

export async function cancelAlarm(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
}

/** The alarm the system will fire, or null if none is scheduled. */
export async function readScheduledAlarm(): Promise<ScheduledAlarm | null> {
  const requests = await Notifications.getAllScheduledNotificationsAsync();
  for (const r of requests) {
    const d = alarmData(r.content.data);
    if (d) return { id: r.identifier, alarmAt: d.alarmAt };
  }
  return null;
}

/** True when the user tapped one of our alarm notifications. */
export function isAlarmResponse(response: Notifications.NotificationResponse | null | undefined): boolean {
  return !!response && alarmData(response.notification.request.content.data) !== null;
}
