import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Medication } from '../types/medication';
import { tr } from '../i18n';

/**
 * Low-stock reminders that also arrive when the app is closed:
 * from WARN_DAYS before a medication runs out, one notification a day at
 * REMIND_HOUR. Re-planned whenever stock or schedule changes.
 */
export const WARN_DAYS = 3;
const REMIND_HOUR = 10;
const CHANNEL_ID = 'stock_reminders';
const ID_BASE = 900_000_000; // separate id range from dose alarms

/** Average units used per day according to the schedule (0 = no fixed schedule). */
export function unitsPerDay(med: Medication): number {
  const perIntake = med.doseCount || 1;
  const timesPerDay = med.times?.length || 0;
  switch (med.frequency) {
    case 'as_needed':
      return 0;
    case 'every_other_day':
      return (timesPerDay * perIntake) / 2;
    case 'specific_days':
      return med.daysOfWeek?.length ? (timesPerDay * perIntake * med.daysOfWeek.length) / 7 : timesPerDay * perIntake;
    default:
      return timesPerDay * perIntake;
  }
}

/** Days of supply left, or null when it can't be estimated. */
export function daysOfSupply(med: Medication): number | null {
  const perDay = unitsPerDay(med);
  if (perDay <= 0) return null;
  return Math.max(0, med.stock) / perDay;
}

export interface PlannedStockReminder {
  id: number;
  at: Date;
  medicationId: string;
  daysLeft: number;
}

/** Reminder times for the next few days (pure, for tests). */
export function planStockReminders(medications: Medication[], now: Date, horizonDays = 14): PlannedStockReminder[] {
  const out: PlannedStockReminder[] = [];
  medications.forEach((med, index) => {
    if (med.endDate && med.endDate < toYmd(now)) return; // treatment finished
    const supply = daysOfSupply(med);
    if (supply === null) return;
    for (let d = 0; d < horizonDays; d++) {
      const daysLeft = supply - d;
      if (daysLeft > WARN_DAYS) continue;
      if (daysLeft < -1) break; // stop a day after it ran out
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, REMIND_HOUR, 0, 0, 0);
      if (at.getTime() <= now.getTime()) continue;
      out.push({ id: ID_BASE + index * 100 + d, at, medicationId: med.id, daysLeft: Math.max(0, Math.floor(daysLeft)) });
      if (out.filter(r => r.medicationId === med.id).length >= 4) break;
    }
  });
  return out;
}

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function syncStockReminders(medications: Medication[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: tr('تذكير المخزون'),
      description: tr('تنبيه قبل نفاد الدواء'),
      importance: 3,
      visibility: 0,
    });
    const pending = await LocalNotifications.getPending();
    const old = pending.notifications.filter(n => n.id >= ID_BASE);
    if (old.length) await LocalNotifications.cancel({ notifications: old.map(n => ({ id: n.id })) });

    const plan = planStockReminders(medications, new Date());
    if (plan.length === 0) return;
    await LocalNotifications.schedule({
      notifications: plan.map(r => {
        const med = medications.find(m => m.id === r.medicationId)!;
        return {
          id: r.id,
          channelId: CHANNEL_ID,
          title: tr(`الدواء يقارب على النفاد: ${med.name}`),
          body:
            r.daysLeft <= 0
              ? tr('نفد المخزون أو سينفد اليوم. اطلب عبوة جديدة.')
              : tr(`يكفي تقريباً ${r.daysLeft} يوم. اطلب عبوة جديدة من الصيدلية.`),
          schedule: { at: r.at, allowWhileIdle: true },
          extra: { kind: 'stock', medicationId: med.id },
          autoCancel: true,
        };
      }),
    });
  } catch (e) {
    console.warn('Failed to schedule stock reminders:', e);
  }
}
