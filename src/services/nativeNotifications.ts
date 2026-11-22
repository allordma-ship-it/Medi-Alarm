import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { DoseLog, Medication } from '../types/medication';
import { daysAgoStr, isScheduledOn } from '../utils/date';
import { tr } from '../i18n';

const CHANNEL_ID = 'dose_reminders';
const DAYS_AHEAD = 7;

export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

function slotId(dateStr: string, medId: string, time: string): number {
  const key = `${dateStr}|${medId}|${time}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  return (h & 0x7fffffff) || 1;
}

let initialized = false;

export async function initNativeNotifications(
  onOpenDose: (medicationId: string, scheduledTime: string, scheduledDate?: string) => void
): Promise<void> {
  if (!isNativeApp() || initialized) return;
  initialized = true;

  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();

    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact.exact_alarm !== 'granted') await LocalNotifications.changeExactNotificationSetting();
    } catch {
      // Exact-alarm settings are not exposed on every Android version.
    }

    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: tr('تذكير مواعيد الأدوية'),
      description: tr('تنبيهات مواعيد الجرعات'),
      importance: 5,
      visibility: 0, // Private: hide medication details on the lock screen.
      vibration: true,
      lights: true,
      lightColor: '#1E88E5',
    });

    await LocalNotifications.addListener('localNotificationActionPerformed', action => {
      const extra = action.notification.extra as {
        medicationId?: string;
        scheduledTime?: string;
        date?: string;
      } | undefined;
      if (extra?.medicationId && extra.scheduledTime) {
        onOpenDose(extra.medicationId, extra.scheduledTime, extra.date);
      }
    });
  } catch (e) {
    console.warn('Native notifications init failed:', e);
  }
}

export async function scheduleSnoozeReminder(
  medication: Medication,
  scheduledDate: string,
  scheduledTime: string,
  minutes = 10
): Promise<void> {
  if (!isNativeApp()) return;
  const delay = Math.max(1, Math.min(180, Math.floor(minutes)));
  const at = new Date(Date.now() + delay * 60 * 1000);
  const id = slotId(`snooze-${Date.now()}`, medication.id, scheduledTime);

  await LocalNotifications.schedule({
    notifications: [{
      id,
      channelId: CHANNEL_ID,
      title: tr(`⏰ تذكير مؤجل: ${medication.name}`),
      body: tr(`موعد الجرعة الأصلي: ${scheduledTime}`),
      schedule: { at, allowWhileIdle: true },
      extra: {
        kind: 'snooze',
        medicationId: medication.id,
        scheduledTime,
        date: scheduledDate,
      },
      autoCancel: true,
    }],
  });
}

/** Refresh the rolling seven-day reminder window without deleting snoozes or other app notifications. */
export async function syncNativeReminders(medications: Medication[], doseLogs: DoseLog[]): Promise<void> {
  if (!isNativeApp()) return;

  try {
    const pending = await LocalNotifications.getPending();
    const oldDoseReminders = pending.notifications.filter(n => {
      const extra = n.extra as {
        kind?: string;
        date?: string;
        medicationId?: string;
        scheduledTime?: string;
      } | undefined;
      // Include legacy reminders from older app versions, but never cancel unrelated notifications.
      return extra?.kind === 'dose_reminder' ||
        (!!extra && !extra.kind && !!extra.date && !!extra.medicationId && !!extra.scheduledTime);
    });
    if (oldDoseReminders.length > 0) {
      await LocalNotifications.cancel({
        notifications: oldDoseReminders.map(n => ({ id: n.id })),
      });
    }

    const now = new Date();
    const handled = new Set(doseLogs.map(l => `${l.scheduledDate}|${l.medicationId}|${l.scheduledTime}`));
    const notifications: LocalNotificationSchema[] = [];

    for (let offset = 0; offset < DAYS_AHEAD; offset++) {
      const dateStr = daysAgoStr(-offset, now);
      const [y, mo, d] = dateStr.split('-').map(Number);

      for (const med of medications) {
        if (!isScheduledOn(med, dateStr)) continue;
        for (const time of med.times || []) {
          if (handled.has(`${dateStr}|${med.id}|${time}`)) continue;
          const [h, m] = time.split(':').map(Number);
          if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) continue;
          const at = new Date(y, mo - 1, d, h, m, 0, 0);
          if (at.getTime() <= now.getTime()) continue;

          notifications.push({
            id: slotId(dateStr, med.id, time),
            channelId: CHANNEL_ID,
            title: tr(`⏰ حان موعد دواء ${med.name}`),
            body: tr(`الجرعة: ${med.doseCount} × ${med.strengthAmount} ${med.strengthUnit} — الساعة ${time}`),
            schedule: { at, allowWhileIdle: true },
            extra: { kind: 'dose_reminder', medicationId: med.id, scheduledTime: time, date: dateStr },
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
