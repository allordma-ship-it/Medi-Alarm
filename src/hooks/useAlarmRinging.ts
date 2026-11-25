import { useEffect } from 'react';
import type { RingtoneOption } from '../types/medication';
import { soundService } from '../services/sound';

const PATTERN_SECONDS = 2.3; // length of one ringtone phrase incl. pause

/**
 * Rings the chosen tone for `ringSeconds`, then stops (the alarm stays on
 * screen until the user acts). Vibrates for the same time when `vibrate`.
 */
export function useAlarmRinging(
  active: boolean,
  tone: RingtoneOption,
  ringSeconds: number,
  vibrate: boolean,
  muted: boolean,
  /** Changes for every new alert, so back-to-back alarms each ring. */
  ringKey: string
): void {
  useEffect(() => {
    if (!active || muted) return;

    const canVibrate = vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator;
    if (canVibrate) {
      const pattern: number[] = [];
      for (let t = 0; t < ringSeconds * 1000; t += 1000) pattern.push(600, 400);
      try {
        navigator.vibrate(pattern);
      } catch {
        // vibration not allowed
      }
    }

    soundService.playRingtone(tone);
    const started = Date.now();
    const interval = setInterval(() => {
      if (Date.now() - started + PATTERN_SECONDS * 1000 > ringSeconds * 1000 + 300) {
        clearInterval(interval);
        return;
      }
      soundService.playRingtone(tone);
    }, PATTERN_SECONDS * 1000);

    return () => {
      clearInterval(interval);
      if (canVibrate) {
        try {
          navigator.vibrate(0);
        } catch {
          // ignore
        }
      }
    };
  }, [active, tone, ringSeconds, vibrate, muted, ringKey]);
}
