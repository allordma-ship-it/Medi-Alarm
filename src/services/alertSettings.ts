import type { AlertMethodOption, RingtoneOption, UserProfile } from '../types/medication';

/**
 * Alert preferences from the account page, normalised in one place so the
 * in-app alarm and the Android notifications behave the same way.
 */
export interface AlertSettings {
  tone: RingtoneOption;
  /** How long each alert rings, in seconds (5, 10, 15 or 30). */
  ringSeconds: 5 | 10 | 15 | 30;
  /** Total alerts per dose while it isn't taken/skipped; 0 = until confirmed. */
  repeatCount: number;
  /** Minutes between repeated alerts. */
  intervalMinutes: number;
  method: AlertMethodOption;
  /** Vibrate with the alert. */
  vibrate: boolean;
  /** Show the full-screen alarm inside the app (otherwise a small banner). */
  fullScreen: boolean;
  /** Ring inside the app at all ("notifications" = system notification only). */
  inApp: boolean;
  /** Alarm volume in % of maximum (25–100), or -1 to keep the phone's alarm volume. */
  volume: number;
}

const TONES: RingtoneOption[] = ['gentle', 'chime', 'bell', 'pulse'];
const RING_SECONDS = [5, 10, 15, 30] as const;

/** Cap for "until confirmed", so Android's pending-alarm limit is never hit. */
export const MAX_REPEATS_UNTIL_CONFIRMED = 12;

export function getAlertSettings(profile: Partial<UserProfile>): AlertSettings {
  const tone = TONES.includes(profile.ringtone as RingtoneOption) ? (profile.ringtone as RingtoneOption) : 'gentle';
  const ring = RING_SECONDS.find(s => s === Number(profile.ringDurationSeconds)) ?? 15;
  const repeat = Number.isFinite(Number(profile.repeatCount)) && Number(profile.repeatCount) >= 0 ? Math.floor(Number(profile.repeatCount)) : 3;
  const interval = Number(profile.reminderIntervalMinutes) > 0 ? Number(profile.reminderIntervalMinutes) : 10;
  const method: AlertMethodOption = (['sound', 'sound_vibration', 'visual_sound', 'notifications'] as const).includes(
    profile.alertMethod as AlertMethodOption
  )
    ? (profile.alertMethod as AlertMethodOption)
    : 'visual_sound';

  return {
    tone,
    ringSeconds: ring,
    repeatCount: repeat,
    intervalMinutes: interval,
    method,
    vibrate: method !== 'sound',
    fullScreen: method === 'visual_sound',
    inApp: method !== 'notifications',
    volume: [25, 50, 75, 100].includes(Number(profile.alarmVolume)) ? Number(profile.alarmVolume) : -1,
  };
}

/** Number of alerts for one dose (the first one plus repeats). */
export function alertsPerDose(s: AlertSettings): number {
  return s.repeatCount === 0 ? MAX_REPEATS_UNTIL_CONFIRMED : Math.max(1, s.repeatCount);
}

/**
 * Minutes after the scheduled time at which alerts fire: 0, interval, 2×interval…
 * "Until confirmed" keeps going for the rest of the day in the app
 * (Android notifications stop after MAX_REPEATS_UNTIL_CONFIRMED).
 */
export function alertOffsets(s: AlertSettings, untilConfirmedLimit = alertsPerDose(s)): number[] {
  const count = s.repeatCount === 0 ? untilConfirmedLimit : Math.max(1, s.repeatCount);
  return Array.from({ length: count }, (_, k) => k * s.intervalMinutes);
}
