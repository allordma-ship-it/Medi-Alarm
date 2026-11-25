import { describe, expect, it } from 'vitest';
import { alertOffsets, alertsPerDose, getAlertSettings, MAX_REPEATS_UNTIL_CONFIRMED } from '../services/alertSettings';

describe('alert settings', () => {
  it('keeps 0 as "until confirmed" (was turned into 3 before)', () => {
    const s = getAlertSettings({ repeatCount: 0 });
    expect(s.repeatCount).toBe(0);
    expect(alertsPerDose(s)).toBe(MAX_REPEATS_UNTIL_CONFIRMED);
  });
  it('repeats at the chosen interval', () => {
    expect(alertOffsets(getAlertSettings({ repeatCount: 3, reminderIntervalMinutes: 15 }))).toEqual([0, 15, 30]);
    expect(alertOffsets(getAlertSettings({ repeatCount: 1, reminderIntervalMinutes: 5 }))).toEqual([0]);
  });
  it('until confirmed uses the given limit', () => {
    expect(alertOffsets(getAlertSettings({ repeatCount: 0, reminderIntervalMinutes: 30 }), 4)).toEqual([0, 30, 60, 90]);
  });
  it('maps the alert method', () => {
    expect(getAlertSettings({ alertMethod: 'sound' })).toMatchObject({ vibrate: false, fullScreen: false, inApp: true });
    expect(getAlertSettings({ alertMethod: 'sound_vibration' })).toMatchObject({ vibrate: true, fullScreen: false, inApp: true });
    expect(getAlertSettings({ alertMethod: 'visual_sound' })).toMatchObject({ vibrate: true, fullScreen: true, inApp: true });
    expect(getAlertSettings({ alertMethod: 'notifications' })).toMatchObject({ inApp: false });
  });
  it('falls back to safe defaults for invalid values', () => {
    const s = getAlertSettings({ ringDurationSeconds: 7 as never, ringtone: 'x' as never, reminderIntervalMinutes: -1 });
    expect(s).toMatchObject({ ringSeconds: 15, tone: 'gentle', intervalMinutes: 10 });
  });
});

describe('alarm volume', () => {
  it('keeps the phone volume unless a level is chosen', () => {
    expect(getAlertSettings({}).volume).toBe(-1);
    expect(getAlertSettings({ alarmVolume: 75 }).volume).toBe(75);
    expect(getAlertSettings({ alarmVolume: 33 }).volume).toBe(-1);
  });
});
