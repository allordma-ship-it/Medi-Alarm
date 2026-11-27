import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { DoseLog, Medication, RingtoneOption } from '../types/medication';
import { getStoredUserProfile } from './storage';
import { alertOffsets, alertsPerDose, getAlertSettings, type AlertSettings } from './alertSettings';
import { daysAgoStr, isScheduledOn } from '../utils/date';
import { tr, isEnglish } from '../i18n';
import { DoseAlarm, type NativeAlarm } from '../plugins/doseAlarm';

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

const LEGACY_CHANNEL_IDS = ['dose_reminders', 'dose_gentle', 'dose_chime', 'dose_bell', 'dose_pulse'];
const CHANNEL_PREFIX = 'mr_';

const TONE_NAMES: Record<RingtoneOption, string> = {
  gentle: 'نغمة هادئة',
  chime: 'نغمة المستشفى',
  bell: 'جرس الكريستال',
  pulse: 'نغمة إيقاعية',
};

/**
 * Android fixes a channel's sound and vibration once it is created, so each
 * combination of tone, ring length and vibration gets its own channel
 * (sound file res/raw/mr_<tone>_<seconds>.ogg). Only the channel for the
 * current settings is kept; old ones are deleted.
 */
const channelFor = (a: AlertSettings) => `${CHANNEL_PREFIX}${a.tone}_${a.ringSeconds}_${a.vibrate ? 'v' : 'n'}`;
const soundFor = (a: AlertSettings) => `mr_${a.tone}_${a.ringSeconds}.ogg`;
const currentSettings = () => getAlertSettings(getStoredUserProfile());

const MAX_PENDING = 400; // Android allows ~500 pending alarms per app
const MAX_DAYS = 30;

export interface DueDose {
  medicationId: string;
  scheduledTime: string;
  scheduledDate: string;
}

interface ReminderExtra {
  kind: 'dose' | 'snooze';
  /** 0 = first alert, 1… = repeat number */
  repeat?: number;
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

    // Alarm channels are created by the native DoseAlarm module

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

let activeChannel = '';

/** Creates the channel for the current alert settings and removes the others. */
async function ensureChannel(a: AlertSettings): Promise<string> {
  const id = channelFor(a);
  if (activeChannel === id) return id;
  await LocalNotifications.createChannel({
    id,
    name: `${tr('تذكير مواعيد الأدوية')} – ${tr(TONE_NAMES[a.tone])}`,
    description: tr('تنبيهات مواعيد الجرعات'),
    importance: 5,
    visibility: 0, // private: lock screen hides the content
    sound: soundFor(a),
    vibration: a.vibrate,
    lights: true,
    lightColor: '#00897B',
  });
  try {
    const { channels } = await LocalNotifications.listChannels();
    for (const ch of channels) {
      if (ch.id !== id && (ch.id.startsWith(CHANNEL_PREFIX) || LEGACY_CHANNEL_IDS.includes(ch.id))) {
        await LocalNotifications.deleteChannel({ id: ch.id });
      }
    }
  } catch {
    // listing not supported: leave old channels
  }
  activeChannel = id;
  return id;
}

/** How many days ahead fit under the pending-alarm limit. */
function daysAhead(medications: Medication[], alerts: number): number {
  const timesPerDay = new Set(medications.flatMap(m => m.times)).size || 1;
  return Math.max(1, Math.min(MAX_DAYS, Math.floor(MAX_PENDING / (timesPerDay * alerts))));
}

/**
 * Re-schedules all dose reminders from now on.
 * Doses that are already taken/skipped are not scheduled. Snoozes are kept.
 */
export async function syncNativeReminders(medications: Medication[], doseLogs: DoseLog[]): Promise<void> {
  if (!isNativeApp()) return;

  try {
    // Older versions scheduled through the notification plugin: clear those
    const pending = await LocalNotifications.getPending();
    const legacy = pending.notifications.filter(n => (n.extra as { kind?: string } | undefined)?.kind !== 'stock');
    if (legacy.length > 0) {
      await LocalNotifications.cancel({ notifications: legacy.map(n => ({ id: n.id })) });
    }
  } catch {
    // nothing to clear
  }

  try {
    const settings = currentSettings();
    const offsets = alertOffsets(settings);
    const now = new Date();
    const handled = new Set(doseLogs.map(l => `${l.scheduledDate}|${l.medicationId}|${l.scheduledTime}`));
    const alarms: NativeAlarm[] = [];

    for (let offset = 0, days = daysAhead(medications, alertsPerDose(settings)); offset < days; offset++) {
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
        const title = meds.length === 1 ? meds[0].name : tr(`حان موعد ${meds.length} أدوية`);
        const body =
          meds.length === 1
            ? tr(`الجرعة: ${meds[0].doseCount} × ${meds[0].strengthAmount} ${meds[0].strengthUnit}`)
            : meds.map(x => `${x.name} (${x.doseCount} × ${x.strengthAmount} ${x.strengthUnit})`).join('\n');

        // First alert + repeats while the dose isn't recorded
        offsets.forEach((minutesLater, repeat) => {
          const at = new Date(y, mo - 1, d, h, m + minutesLater, 0, 0);
          if (at.getTime() <= now.getTime()) return;
          alarms.push({
            id: hashId(`dose|${dateStr}|${time}|${repeat}`),
            at: at.getTime(),
            title: repeat === 0 ? title : `${title} (${tr('تذكير')} ${repeat + 1})`,
            body,
            date: dateStr,
            time,
            medIds: meds.map(x => x.id),
            medNames: meds.map(x => x.name),
            repeat,
            offsetMin: minutesLater,
          });
        });
      }
    }

    const recent = daysAgoStr(2, now);
    const done = doseLogs
      .filter(l => l.scheduledDate >= recent)
      .map(l => `${l.scheduledDate}|${l.scheduledTime}|${l.medicationId}`);

    await DoseAlarm.schedule({
      alarms,
      settings: {
        tone: settings.tone,
        ringSeconds: settings.ringSeconds,
        vibrate: settings.vibrate,
        volume: settings.volume,
        snoozeMinutes: 10,
        rtl: !isEnglish(),
        labels: {
          heading: tr('تنبيه جرعة الدواء الآن'),
          take: tr('أخذت الدواء'),
          takeAll: tr('أخذت الكل'),
          takeOne: tr('أخذت'),
          skip: tr('تخطي'),
          snooze: tr('تأجيل 10 دقائق'),
          stop: tr('إيقاف'),
          channel: tr('منبه مواعيد الأدوية'),
          channelDescription: tr('تنبيهات مواعيد الجرعات'),
          nextDose: tr('الجرعة القادمة'),
          noDose: tr('لا توجد جرعات قادمة'),
          today: tr('اليوم'),
          tomorrow: tr('غداً'),
        },
      },
      done,
    });
  } catch (e) {
    console.warn('Failed to schedule native alarms:', e);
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
          channelId: await ensureChannel(currentSettings()),
          sound: soundFor(currentSettings()),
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
