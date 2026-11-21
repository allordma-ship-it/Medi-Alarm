import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { DoseLog, Medication } from '../types/medication';
import { daysAgoStr, isScheduledOn } from '../utils/date';
import { tr } from '../i18n';

/**
 * Native Android reminders (APK only).
 * Notifications are scheduled with the Android AlarmManager, so they ring
 * even when the app is closed or the phone was restarted.
 */

const CHANNEL_ID = 'dose_reminders';
const DAYS_AHEAD = 7; // keep well below Android's ~500 pending alarms limit

export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

/** Stable 31-bit positive id for a (date, medication, time) slot. */
function slotId(dateStr: string, medId: string, time: string): number {
  const key = `${dateStr}|${medId}|${time}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  return (h & 0x7fffffff) || 1;
}

let initialized = false;

export async function initNativeNotifications(
  onOpenDose: (medicationId: string, scheduledTime: string) => void
): Promise<void> {
  if (!isNativeApp() || initialized) return;
  initialized = true;

  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();

    // Android 12+: exact alarms so the reminder rings on time, not minutes later
    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact.exact_alarm !== 'granted') await LocalNotifications.changeExactNotificationSetting();
    } catch {
      // Not supported on this Android version
    }

    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: tr('تذكير مواعيد الأدوية'),
      description: tr('تنبيهات مواعيد الجرعات'),
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#1E88E5',
    });

    await LocalNotifications.addListener('localNotificationActionPerformed', action => {
      const extra = action.notification.extra as { medicationId?: string; scheduledTime?: string } | undefined;
      if (extra?.medicationId && extra.scheduledTime) {
        onOpenDose(extra.medicationId, extra.scheduledTime);
      }
    });
  } catch (e) {
    console.warn('Native notifications init failed:', e);
  }
}

/**
 * Re-schedules all reminders for the next DAYS_AHEAD days.
 * Doses that are already taken/skipped are not scheduled.
 */
export async function syncNativeReminders(medications: Medication[], doseLogs: DoseLog[]): Promise<void> {
  if (!isNativeApp()) return;

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
    }

    const now = new Date();
    const handled = new Set(doseLogs.map(l => `${l.scheduledDate}|${l.medicationId}|${l.scheduledTime}`));
    const notifications: LocalNotificationSchema[] = [];

    for (let offset = 0; offset < DAYS_AHEAD; offset++) {
      const dateStr = daysAgoStr(-offset, now);
      const [y, mo, d] = dateStr.split('-').map(Number);

      for (const med of medications) {
        if (!isScheduledOn(med, dateStr)) continue;
        for (const time of med.times) {
          if (handled.has(`${dateStr}|${med.id}|${time}`)) continue;
          const [h, m] = time.split(':').map(Number);
          const at = new Date(y, mo - 1, d, h, m, 0, 0);
          if (at.getTime() <= now.getTime()) continue;

          notifications.push({
            id: slotId(dateStr, med.id, time),
            channelId: CHANNEL_ID,
            title: tr(`⏰ حان موعد دواء ${med.name}`),
            body: tr(`الجرعة: ${med.doseCount} × ${med.strengthAmount} ${med.strengthUnit} — الساعة ${time}`),
            schedule: { at, allowWhileIdle: true },
            extra: { medicationId: med.id, scheduledTime: time, date: dateStr },
            autoCancel: true,
          });
        }
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (e) {
    console.warn('Failed to schedule native reminders:', e);
  }
}
