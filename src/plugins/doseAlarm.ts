import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';

/** Native dose alarm (android/app/src/main/java/com/mediremind/app/alarm). */
export interface NativeAlarm {
  id: number;
  /** epoch ms */
  at: number;
  title: string;
  body: string;
  date: string;
  time: string;
  medIds: string[];
  /** names in the same order as medIds (shown on the lock-screen alarm) */
  medNames: string[];
  repeat: number;
  /** minutes after the dose time (repeat alerts); lets Android recompute the time after a time-zone change */
  offsetMin: number;
}

export interface AlarmAction {
  type: 'taken' | 'skipped';
  date: string;
  time: string;
  medIds: string[];
  /** epoch ms when the button was pressed */
  at: number;
}

export interface AlarmStatus {
  exactAlarms: boolean;
  fullScreen: boolean;
  notifications: boolean;
  batteryUnrestricted: boolean;
  /** exact = on time (alarm clock); inexact = Android may delay alarms; none = nothing scheduled */
  scheduleMode: 'exact' | 'inexact' | 'none';
  manufacturer: string;
}

export interface DoseAlarmPlugin {
  schedule(options: {
    alarms: NativeAlarm[];
    settings: {
      tone: string;
      ringSeconds: number;
      vibrate: boolean;
      /** % of max alarm volume, -1 = phone's level */
      volume: number;
      snoozeMinutes: number;
      rtl: boolean;
      labels: Record<string, string>;
    };
    /** "date|time|medId" of doses already taken/skipped */
    done: string[];
  }): Promise<void>;
  scheduleTestAlarm(options?: { delaySeconds?: number; title?: string; body?: string }): Promise<void>;
  consumeActions(): Promise<{ actions: AlarmAction[] }>;
  getStatus(): Promise<AlarmStatus>;
  openFullScreenSettings(): Promise<void>;
  openExactAlarmSettings(): Promise<void>;
  openBatterySettings(): Promise<void>;
  openNotificationSettings(): Promise<void>;
  /** Android Keystore-backed secret storage (AES-256-GCM) */
  secureSet(options: { name: string; value: string }): Promise<void>;
  secureGet(options: { name: string }): Promise<{ value: string }>;
  /** Android print dialog (print or "Save as PDF") for an HTML page */
  printHtml(options: { html: string; jobName: string }): Promise<void>;
  addListener(event: 'actionsPending', cb: () => void): Promise<PluginListenerHandle>;
}

export const DoseAlarm = registerPlugin<DoseAlarmPlugin>('DoseAlarm');
