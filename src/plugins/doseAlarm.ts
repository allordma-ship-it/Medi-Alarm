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
}

export interface AlarmAction {
  type: 'taken' | 'skipped';
  date: string;
  time: string;
  medIds: string[];
  /** epoch ms when the button was pressed */
  at: number;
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
  consumeActions(): Promise<{ actions: AlarmAction[] }>;
  getStatus(): Promise<{ exactAlarms: boolean; fullScreen: boolean }>;
  openFullScreenSettings(): Promise<void>;
  /** Android print dialog (print or "Save as PDF") for an HTML page */
  printHtml(options: { html: string; jobName: string }): Promise<void>;
  addListener(event: 'actionsPending', cb: () => void): Promise<PluginListenerHandle>;
}

export const DoseAlarm = registerPlugin<DoseAlarmPlugin>('DoseAlarm');
