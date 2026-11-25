import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { DoseLog, Medication, RingtoneOption } from '../types/medication';
import { getStoredUserProfile } from './storage';
import { daysAgoStr, isScheduledOn } from '../utils/date';
import { tr } from '../i18n';

/**
 * Native Android reminders (APK only).
 * Notifications are scheduled with the Android AlarmManager, so they ring
 * even when the app is closed or the phone was restarted.
 *
 * - One notification per (date, time): several medications due at the same
 *   minute share one alarm. Android throttles idle alarms (~1 per 9 min per
 *   app in Doze), so separate alarms at the same minute could be dropped.
 * - The schedule is refreshed whenever the app is opened/resumed and hourly,
 *   so the window keeps moving forward day by day.
 * - Lock screen shows no medication names (private visibility).
 */

const LEGACY_CHANNEL_ID = 'dose_reminders'; // first versions: phone's default sound

/**
 * Android fixes a channel's sound once it is created, so every ringtone gets
 * its own channel with its own sound file from res/raw (mr_<tone>.wav).
 */
const RINGTONES: Array<{ id: RingtoneOption; name: string }> = [
  { id: 'gentle', name: 'نغمة هادئة' },
  { id: 'chime', name: 'نغمة المستشفى' },
  { id: 'bell', name: 'جرس الكريستال' },
  { id: 'pulse', name: 'نغمة إيقاعية' },
];
const channelFor = (tone: RingtoneOption) => `dose_${tone}`;
const soundFor = (tone: RingtoneOption) => `mr_${tone}.wav`;

function currentTone(): RingtoneOption {
  const tone = getStoredUserProfile().ringtone;
  return RINGTONES.some(r => r.id === tone) ? tone : 'gentle';
}
const MAX_PENDING = 400; // Android allows ~500 pending alarms per app
const MIN_DAYS = 7;
const MAX_DAYS = 30;

export interface DueDose {
  medicationId: string;
  scheduledTime: string;
  scheduledDate: string;
}

interface ReminderExtra {
  kind: 'dose' | 'snooze';
  date: string;
  scheduledTime: string;
  medicationIds: string[];
}

export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

/** Stable 31-bit positive id. */
function hashId(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  return (h & 0x7fffffff) || 1;
}

let initialized = false;

export async function initNativeNotifications(onOpenDoses: (doses: DueDose[]) => void): Promise<void> {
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

    for (const r of RINGTONES) {
      await LocalNotifications.createChannel({
        id: channelFor(r.id),
        name: `${tr('تذكير مواعيد الأدوية')} – ${tr(r.name)}`,
        description: tr('تنبيهات مواعيد الجرعات'),
        importance: 5,
        visibility: 0, // private: lock screen hides the content
        sound: soundFor(r.id),
        vibration: true,
        lights: true,
        lightColor: '#1E88E5',
      });
    }
    try {
      await LocalNotifications.deleteChannel({ id: LEGACY_CHANNEL_ID });
    } catch {
      // already gone
    }

    await LocalNotifications.addListener('localNotificationActionPerformed', action => {
      const extra = action.notification.extra as Partial<ReminderExtra> | undefined;
      if (!extra?.medicationIds?.length || !extra.scheduledTime || !extra.date) return;
      onOpenDoses(
        extra.medicationIds.map(medicationId => ({
          medicationId,
          scheduledTime: extra.scheduledTime!,
          scheduledDate: extra.date!,
        }))
      );
    });
  } catch (e) {
    console.warn('Native notifications init failed:', e);
  }
}

/** How many days ahead fit under the pending-alarm limit. */
function daysAhead(medications: Medication[]): number {
  const timesPerDay = new Set(medications.flatMap(m => m.times)).size || 1;
  return Math.max(MIN_DAYS, Math.min(MAX_DAYS, Math.floor(MAX_PENDING / timesPerDay)));
}

/**
 * Re-schedules all dose reminders from now on.
 * Doses that are already taken/skipped are not scheduled. Snoozes are kept.
 */
export async function syncNativeReminders(medications: Medication[], doseLogs: DoseLog[]): Promise<void> {
  if (!isNativeApp()) return;

  try {
    const pending = await LocalNotifications.getPending();
    const toCancel = pending.notifications.filter(n => (n.extra as ReminderExtra | undefined)?.kind !== 'snooze');
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel.map(n => ({ id: n.id })) });
    }

    const tone = currentTone();
    const now = new Date();
    const handled = new Set(doseLogs.map(l => `${l.scheduledDate}|${l.medicationId}|${l.scheduledTime}`));
    const notifications: LocalNotificationSchema[] = [];

    for (let offset = 0, days = daysAhead(medications); offset < days; offset++) {
      const dateStr = daysAgoStr(-offset, now);
      const [y, mo, d] = dateStr.split('-').map(Number);

      // Group medications by time for this day
      const byTime = new Map<string, Medication[]>();
      for (const med of medications) {
        if (!isScheduledOn(med, dateStr)) continue;
        for (const time of med.times) {
          if (handled.has(`${dateStr}|${med.id}|${time}`)) continue;
          byTime.set(time, [...(byTime.get(time) || []), med]);
        }
      }

      for (const [time, meds] of byTime) {
        const [h, m] = time.split(':').map(Number);
        const at = new Date(y, mo - 1, d, h, m, 0, 0);
        if (at.getTime() <= now.getTime()) continue;

        const extra: ReminderExtra = { kind: 'dose', date: dateStr, scheduledTime: time, medicationIds: meds.map(x => x.id) };
        const names = meds.map(x => x.name).join('، ');
        notifications.push({
          id: hashId(`dose|${dateStr}|${time}`),
          channelId: channelFor(tone),
          sound: soundFor(tone),
          title: meds.length === 1 ? tr(`⏰ حان موعد دواء ${meds[0].name}`) : tr(`⏰ حان موعد ${meds.length} أدوية`),
          body:
            meds.length === 1
              ? tr(`الجرعة: ${meds[0].doseCount} × ${meds[0].strengthAmount} ${meds[0].strengthUnit} — الساعة ${time}`)
              : tr(`${names} — الساعة ${time}`),
          schedule: { at, allowWhileIdle: true },
          extra,
          autoCancel: true,
        });
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (e) {
    console.warn('Failed to schedule native reminders:', e);
  }
}

/** Snooze as a real Android alarm, so it rings even if the app is closed meanwhile. */
export async function scheduleNativeSnooze(med: Medication, dose: DueDose, minutes: number): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const extra: ReminderExtra = { kind: 'snooze', date: dose.scheduledDate, scheduledTime: dose.scheduledTime, medicationIds: [med.id] };
    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashId(`snooze|${dose.scheduledDate}|${med.id}|${dose.scheduledTime}`),
          channelId: channelFor(currentTone()),
          sound: soundFor(currentTone()),
          title: tr(`⏰ حان موعد دواء ${med.name}`),
          body: tr(`الجرعة: ${med.doseCount} × ${med.strengthAmount} ${med.strengthUnit} — الساعة ${dose.scheduledTime}`),
          schedule: { at: new Date(Date.now() + minutes * 60 * 1000), allowWhileIdle: true },
          extra,
          autoCancel: true,
        },
      ],
    });
  } catch (e) {
    console.warn('Failed to schedule snooze:', e);
  }
}

/** Cancel a pending snooze once the dose is logged. */
export async function cancelNativeSnooze(medicationId: string, scheduledDate: string, scheduledTime: string): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: hashId(`snooze|${scheduledDate}|${medicationId}|${scheduledTime}`) }],
    });
  } catch {
    // nothing pending
  }
}
