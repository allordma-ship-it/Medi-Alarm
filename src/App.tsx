/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { Medication, DoseLog, UserProfile, VitalReading } from './types/medication';
import { 
  getStoredMedications, 
  saveStoredMedications, 
  getStoredDoseLogs, 
  saveStoredDoseLogs,
  getStoredUserProfile,
  saveStoredUserProfile,
  getStoredVitals,
  saveStoredVitals
} from './services/storage';
import { initAuth } from './services/auth';
import { saveBackupToDrive, getSessionBackupPassword, AUTH_EXPIRED } from './services/googleDrive';
import { buildBackupText } from './services/backupFile';
import { DoseAlarm, type AlarmAction } from './plugins/doseAlarm';
import { syncStockReminders } from './services/stockReminders';
import { initNativeNotifications, syncNativeReminders, scheduleNativeSnooze, cancelNativeSnooze } from './services/nativeNotifications';
import { soundService } from './services/sound';
import { applyTheme, applyFontSize } from './services/theme';
import { toLocalDateStr, isScheduledOn } from './utils/date';
import { checkInteractions, checkOverdose, checkDuplicates } from './services/drugInteractions';
import { TopHeader } from './components/TopHeader';
import { BottomNav, type MainTab } from './components/BottomNav';
import { TodaySchedule } from './components/TodaySchedule';
const HistoryTracker = lazy(() => import('./components/HistoryTracker').then(m => ({ default: m.HistoryTracker })));
const SafetyAndInteractionsView = lazy(() => import('./components/SafetyAndInteractionsView').then(m => ({ default: m.SafetyAndInteractionsView })));
const MedicationList = lazy(() => import('./components/MedicationList').then(m => ({ default: m.MedicationList })));
const AddEditMedicationPage = lazy(() => import('./components/AddEditMedicationPage').then(m => ({ default: m.AddEditMedicationPage })));
const AccountProfileView = lazy(() => import('./components/AccountProfileView').then(m => ({ default: m.AccountProfileView })));
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { FullScreenAlarmModal } from './components/FullScreenAlarmModal';
import { AlarmBanner } from './components/AlarmBanner';
import { getAlertSettings, alertOffsets } from './services/alertSettings';
import { SmartLowStockModal } from './components/SmartLowStockModal';
import { tr } from './i18n';

export default function App() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [vitals, setVitals] = useState<VitalReading[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(getStoredUserProfile());
  const [activeTab, setActiveTab] = useState<MainTab>('today');
  const [historyInitialSection, setHistoryInitialSection] = useState<'logs' | 'vitals' | 'overview'>('logs');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isDriveConnected, setIsDriveConnected] = useState(false);

  // Full page Add/Edit medication state (Full page, not a popup/bubble)
  const [isMedicationPageOpen, setIsMedicationPageOpen] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);

  // Modals
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [deleteConfirmMedId, setDeleteConfirmMedId] = useState<string | null>(null);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | undefined>(undefined);
  const [smartLowStockAlert, setSmartLowStockAlert] = useState<{ medication: Medication; remainingDoses: number } | null>(null);

  // Full-screen mobile alarm state
  const [alarmDose, setAlarmDose] = useState<{ medication: Medication; scheduledTime: string; scheduledDate: string } | null>(null);
  const [snoozeToast, setSnoozeToast] = useState<{ message: string } | null>(null);
  const [undoToast, setUndoToast] = useState<{ logIds: string[]; message: string } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showUndoToast = (logIds: string | string[], message: string) => {
    const ids = Array.isArray(logIds) ? logIds : [logIds];
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ logIds: ids, message });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
      undoTimerRef.current = null;
    }, 6000);
  };

  // Initial load
  useEffect(() => {
    const loadedMeds = getStoredMedications();
    const loadedLogs = getStoredDoseLogs();
    const loadedVitals = getStoredVitals();
    const loadedProfile = getStoredUserProfile();
    setMedications(loadedMeds);
    setDoseLogs(loadedLogs);
    setVitals(loadedVitals);
    setUserProfile(loadedProfile);
    applyTheme(loadedProfile.theme || 'light');
    applyFontSize(loadedProfile.fontSize || 'normal');

    // Auth listener for Drive connection indicator
    const unsubscribe = initAuth(
      () => setIsDriveConnected(true),
      () => setIsDriveConnected(false)
    );

    // Request notification permission if available
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    return () => unsubscribe();
  }, []);

  // Keep latest data in refs so timers (snooze) never use stale state
  const medicationsRef = useRef<Medication[]>(medications);
  medicationsRef.current = medications;

  // Alarms that already fired today ("date|medId|time") and alarms waiting to be shown
  const firedAlarmKeysRef = useRef<Set<string>>(new Set());
  const [alarmQueue, setAlarmQueue] = useState<Array<{ medication: Medication; scheduledTime: string; scheduledDate: string }>>([]);
  const [alarmSerial, setAlarmSerial] = useState(0); // new value for every alert shown, so each one rings
  const alarmDoseRef = useRef(alarmDose);
  alarmDoseRef.current = alarmDose;

  // Add alarms, skipping doses that are already on screen or waiting in the queue
  const enqueueAlarms = (items: Array<{ medication: Medication; scheduledTime: string; scheduledDate: string }>) => {
    const same = (a: { medication: Medication; scheduledTime: string; scheduledDate: string }, b: typeof a) =>
      a.medication.id === b.medication.id && a.scheduledTime === b.scheduledTime && a.scheduledDate === b.scheduledDate;
    setAlarmQueue(q => {
      const current = alarmDoseRef.current;
      const fresh = items.filter(i => !(current && same(current, i)) && !q.some(x => same(x, i)));
      return fresh.length ? [...q, ...fresh] : q;
    });
  };

  const alertSettings = useMemo(() => getAlertSettings(userProfile), [userProfile]);
  useEffect(() => {
    soundService.volume = alertSettings.volume < 0 ? 1 : alertSettings.volume / 100;
  }, [alertSettings.volume]);

  // Monitor due doses: first alert at the dose time, then repeats every
  // `intervalMinutes` while the dose is neither taken nor skipped.
  useEffect(() => {
    const CATCHUP_MINUTES = Math.min(10, Math.max(1, alertSettings.intervalMinutes - 1)); // fire late if the tab slept

    // In the Android app the native alarm rings in every state (open, closed,
    // locked) and has its own lock-screen screen, so don't ring twice here.
    if (Capacitor.isNativePlatform()) return;

    const checkAlarms = () => {
      const now = new Date();
      const todayStr = toLocalDateStr(now);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const due: Array<{ medication: Medication; scheduledTime: string; scheduledDate: string }> = [];

      for (const med of medications) {
        if (!isScheduledOn(med, todayStr)) continue;
        for (const time of med.times) {
          const [h, m] = time.split(':').map(Number);
          const slotMinutes = h * 60 + m;
          if (nowMinutes < slotMinutes) continue;

          const isAlreadyHandled = doseLogs.some(
            l => l.medicationId === med.id && l.scheduledDate === todayStr && l.scheduledTime === time
          );
          if (isAlreadyHandled) continue;

          // "Until confirmed" keeps repeating for the rest of the day inside the app
          const untilEndOfDay = Math.ceil((24 * 60 - slotMinutes) / alertSettings.intervalMinutes);
          const offsets = alertOffsets(alertSettings, untilEndOfDay);
          offsets.forEach((offset, repeat) => {
            const lateBy = nowMinutes - (slotMinutes + offset);
            if (lateBy < 0 || lateBy > CATCHUP_MINUTES) return;
            const key = `${todayStr}|${med.id}|${time}|${repeat}`;
            if (firedAlarmKeysRef.current.has(key)) return;
            firedAlarmKeysRef.current.add(key);
            due.push({ medication: med, scheduledTime: time, scheduledDate: todayStr });
          });
        }
      }

      if (due.length === 0) return;

      if (!alertSettings.inApp) {
        // "System notifications" method: the APK already shows Android notifications;
        // in a browser, show a browser notification instead of the in-app alarm.
        if (!Capacitor.isNativePlatform() && 'Notification' in window && Notification.permission === 'granted') {
          for (const d of due) {
            try {
              new Notification(tr(`⏰ حان موعد دواء ${d.medication.name}`), {
                body: tr(`الجرعة: ${d.medication.doseCount} × ${d.medication.strengthAmount} ${d.medication.strengthUnit} — الساعة ${d.scheduledTime}`),
                icon: '/assets/app_icon.png',
                tag: `${d.scheduledDate}|${d.medication.id}|${d.scheduledTime}`,
              });
            } catch {
              // ignore
            }
          }
        }
        return;
      }
      enqueueAlarms(due);
    };

    checkAlarms();
    const interval = setInterval(checkAlarms, 10000); // check every 10 seconds
    return () => clearInterval(interval);
  }, [medications, doseLogs, alertSettings]);

  // Doses marked "taken" on the lock-screen alarm: record them in the log
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cancelled = false;

    const applyActions = async () => {
      let actions: AlarmAction[] = [];
      try {
        actions = (await DoseAlarm.consumeActions()).actions || [];
      } catch {
        return;
      }
      if (cancelled || actions.length === 0) return;

      // Storage is always up to date (every change is saved) and, unlike React
      // state, already filled when the app has just started
      const storedLogs = getStoredDoseLogs();
      let logs = storedLogs;
      let meds = getStoredMedications();
      for (const action of actions) {
        if (action.type !== 'taken' && action.type !== 'skipped') continue;
        for (const medId of action.medIds) {
          const med = meds.find(m => m.id === medId);
          if (!med) continue;
          const exists = logs.some(
            l => l.medicationId === medId && l.scheduledDate === action.date && l.scheduledTime === action.time
          );
          if (exists) continue;
          logs = [
            {
              id: `log-${action.at}-${medId}`,
              medicationId: medId,
              medicationName: med.name,
              scheduledDate: action.date,
              scheduledTime: action.time,
              ...(action.type === 'taken'
                ? { takenAt: new Date(action.at).toISOString(), status: 'taken' as const }
                : { status: 'skipped' as const, skippedReason: 'تم التخطي من شاشة التنبيه' }),
              dosageTaken: `${med.strengthAmount} ${med.strengthUnit} (${med.doseCount} وحدة)`,
            },
            ...logs,
          ];
          if (action.type === 'taken') {
            meds = meds.map(m => (m.id === medId ? { ...m, stock: Math.max(0, m.stock - m.doseCount) } : m));
          }
        }
      }
      if (logs !== storedLogs) {
        setDoseLogs(logs);
        saveStoredDoseLogs(logs);
        setMedications(meds);
        saveStoredMedications(meds);
      }
    };

    applyActions();
    const onVisible = () => {
      if (document.visibilityState === 'visible') applyActions();
    };
    document.addEventListener('visibilitychange', onVisible);
    const listener = DoseAlarm.addListener('actionsPending', applyActions);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      listener.then(h => h.remove()).catch(() => {});
    };
  }, []);

  // Native (APK) reminders: ring even when the app is closed
  const doseLogsRef = useRef<DoseLog[]>(doseLogs);
  doseLogsRef.current = doseLogs;

  useEffect(() => {
    initNativeNotifications(doses => {
      // User tapped a reminder: open the full-screen alarm for each dose of that slot
      const items = doses
        .map(d => ({ d, med: medicationsRef.current.find(m => m.id === d.medicationId) }))
        .filter(({ d, med }) =>
          med &&
          !doseLogsRef.current.some(
            l => l.medicationId === d.medicationId && l.scheduledDate === d.scheduledDate && l.scheduledTime === d.scheduledTime
          )
        )
        .map(({ d, med }) => {
          firedAlarmKeysRef.current.add(`${d.scheduledDate}|${d.medicationId}|${d.scheduledTime}`);
          return { medication: med!, scheduledTime: d.scheduledTime, scheduledDate: d.scheduledDate };
        });
      if (items.length > 0) enqueueAlarms(items);
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      await syncNativeReminders(medications, doseLogs);
      await syncStockReminders(medications);
    }, 1500);
    return () => clearTimeout(t);
    // ringtone: pending reminders must move to the channel of the new tone
  }, [medications, doseLogs, alertSettings]);

  // Keep the reminder window moving forward: refresh when the app comes back
  // to the foreground and once an hour while it is open.
  useEffect(() => {
    const resync = () => syncNativeReminders(medicationsRef.current, doseLogsRef.current);
    const onVisible = () => {
      if (document.visibilityState === 'visible') resync();
    };
    document.addEventListener('visibilitychange', onVisible);
    const hourly = setInterval(resync, 60 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(hourly);
    };
  }, []);

  // Automatic Google Drive backup while connected (debounced after every change)
  const isFirstBackupRunRef = useRef(true);
  useEffect(() => {
    if (!isDriveConnected) {
      isFirstBackupRunRef.current = true;
      return;
    }
    if (isFirstBackupRunRef.current) {
      // Don't overwrite the cloud copy right after connecting, before anything changed
      isFirstBackupRunRef.current = false;
      return;
    }
    const t = setTimeout(async () => {
      // Only encrypted backups leave the device: skip until the backup password
      // has been entered in the Drive window during this session.
      const password = getSessionBackupPassword();
      if (!password) return;
      try {
        await saveBackupToDrive(await buildBackupText(medications, doseLogs, password, userProfile, vitals));
      } catch (e) {
        if ((e as Error).message === AUTH_EXPIRED) setIsDriveConnected(false);
        console.warn('Auto backup to Google Drive failed');
      }
    }, 10000);
    return () => clearTimeout(t);
  }, [medications, doseLogs, userProfile, vitals, isDriveConnected]);

  // Pages without their own header still need room for the Android status bar
  const hasOwnTopHeader = activeTab !== 'account' && !(activeTab === 'today' && isMedicationPageOpen);

  // Android status bar icons: light on the blue / dark headers, dark on light pages
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const isDark = document.documentElement.classList.contains('dark');
    const blueHeader = activeTab === 'today' && !isMedicationPageOpen;
    SystemBars.setStyle({
      style: isDark || blueHeader ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
    }).catch(() => {});
  }, [activeTab, isMedicationPageOpen, userProfile.theme]);

  // Show queued alarms one after another (several medications can share the same time)
  useEffect(() => {
    if (alarmDose || alarmQueue.length === 0) return;
    // Drop alarms whose dose was already taken/skipped meanwhile (e.g. after a snooze)
    const pending = alarmQueue.filter(
      a => !doseLogs.some(
        l => l.medicationId === a.medication.id && l.scheduledDate === a.scheduledDate && l.scheduledTime === a.scheduledTime
      )
    );
    const [next, ...rest] = pending;
    setAlarmQueue(rest);
    if (next) {
      setAlarmSerial(n => n + 1);
      setAlarmDose(next);
    }
  }, [alarmDose, alarmQueue, doseLogs]);

  // Save medications on change
  useEffect(() => {
    if (medications.length > 0) {
      saveStoredMedications(medications);
    }
  }, [medications]);

  // Save logs on change
  useEffect(() => {
    if (doseLogs.length > 0) {
      saveStoredDoseLogs(doseLogs);
    }
  }, [doseLogs]);

  // Toggle sound
  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundService.enabled = next;
    if (next) {
      soundService.playRingtone(userProfile.ringtone || 'gentle');
    }
  };

  // Calculate pending doses for today
  const pendingDosesCount = useMemo(() => {
    const todayStr = toLocalDateStr();
    let count = 0;
    for (const med of medications) {
      if (!isScheduledOn(med, todayStr)) continue;
      for (const time of med.times) {
        const isLogged = doseLogs.some(
          l => l.medicationId === med.id && l.scheduledDate === todayStr && l.scheduledTime === time
        );
        if (!isLogged) count++;
      }
    }
    return count;
  }, [medications, doseLogs]);

  // Safety alerts count
  const safetyAlertsCount = useMemo(() => {
    const interactions = checkInteractions(medications);
    const overdoses = [...checkOverdose(medications), ...checkDuplicates(medications)];
    return interactions.length + overdoses.length;
  }, [medications]);

  // Handlers for doses
  const handleTakeDose = (medicationId: string, scheduledTime: string, notes?: string, scheduledDate?: string) => {
    const med = medications.find(m => m.id === medicationId);
    if (!med) return;

    // An alarm opened after midnight belongs to the day it was scheduled for
    const todayStr = scheduledDate || toLocalDateStr();
    cancelNativeSnooze(medicationId, todayStr, scheduledTime);
    const newLog: DoseLog = {
      id: `log-${Date.now()}`,
      medicationId,
      medicationName: med.name,
      scheduledDate: todayStr,
      scheduledTime,
      takenAt: new Date().toISOString(),
      status: 'taken',
      dosageTaken: `${med.strengthAmount} ${med.strengthUnit} (${med.doseCount} وحدة)`,
      notes,
    };

    const updatedLogs = [newLog, ...doseLogs];
    setDoseLogs(updatedLogs);
    saveStoredDoseLogs(updatedLogs);

    // Decrement stock count
    const updatedMeds = medications.map(m => {
      if (m.id === medicationId) {
        return {
          ...m,
          stock: Math.max(0, m.stock - m.doseCount),
        };
      }
      return m;
    });
    setMedications(updatedMeds);
    saveStoredMedications(updatedMeds);
    showUndoToast(newLog.id, `تم تسجيل تناول "${med.name}"`);

    // If remaining doses in stock < 3, trigger smart reminder
    const newStock = Math.max(0, med.stock - med.doseCount);
    const doseCount = med.doseCount || 1;
    const remainingDoses = Math.floor(newStock / doseCount);

    if (remainingDoses < 3) {
      soundService.playWarningSound();

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(tr('تنبيه ذكي: اقتراب نفاد المخزون ⚠️'), {
            body: tr(`يتبقى أقل من 3 جرعات فقط (${remainingDoses <= 0 ? 'نفد المخزون' : remainingDoses === 1 ? 'جرعة واحدة فقط' : 'جرعتان فقط'}) من دواء "${med.name}". احرص على طلب عبوة جديدة الآن لتفادي انقطاع العلاج.`),
            icon: '/favicon.ico',
          });
        } catch (e) {
          console.warn('Notification error:', e);
        }
      }

      setSmartLowStockAlert({
        medication: { ...med, stock: newStock },
        remainingDoses,
      });
    }
  };

  const handleSkipDose = (medicationId: string, scheduledTime: string, reason: string) => {
    const med = medications.find(m => m.id === medicationId);
    if (!med) return;

    const todayStr = toLocalDateStr();
    cancelNativeSnooze(medicationId, todayStr, scheduledTime);
    const newLog: DoseLog = {
      id: `log-${Date.now()}`,
      medicationId,
      medicationName: med.name,
      scheduledDate: todayStr,
      scheduledTime,
      status: 'skipped',
      dosageTaken: `${med.strengthAmount} ${med.strengthUnit}`,
      skippedReason: reason,
    };

    const updatedLogs = [newLog, ...doseLogs];
    setDoseLogs(updatedLogs);
    saveStoredDoseLogs(updatedLogs);
    showUndoToast(newLog.id, `تم تخطي جرعة "${med.name}"`);
  };

  const handleTakeGroup = (items: Array<{ medicationId: string; scheduledTime: string }>, dateOverride?: string) => {
    if (items.length === 0) return;
    const targetDate = dateOverride || toLocalDateStr();
    const nowIso = new Date().toISOString();
    const newLogs: DoseLog[] = [];
    const stockDeductions = new Map<string, number>();

    items.forEach((item, idx) => {
      const med = medications.find(m => m.id === item.medicationId);
      if (!med) return;
      cancelNativeSnooze(item.medicationId, targetDate, item.scheduledTime);
      newLogs.push({
        id: `log-${Date.now()}-${idx}`,
        medicationId: item.medicationId,
        medicationName: med.name,
        scheduledDate: targetDate,
        scheduledTime: item.scheduledTime,
        takenAt: nowIso,
        status: 'taken',
        dosageTaken: `${med.doseCount} × ${med.strengthAmount} ${med.strengthUnit}`,
      });
      stockDeductions.set(med.id, (stockDeductions.get(med.id) || 0) + (med.doseCount || 1));
    });

    if (newLogs.length === 0) return;

    const updatedLogs = [...newLogs, ...doseLogs];
    setDoseLogs(updatedLogs);
    saveStoredDoseLogs(updatedLogs);

    const updatedMeds = medications.map(m => {
      const deduct = stockDeductions.get(m.id);
      if (!deduct) return m;
      return { ...m, stock: Math.max(0, m.stock - deduct) };
    });
    setMedications(updatedMeds);
    saveStoredMedications(updatedMeds);

    showUndoToast(
      newLogs.map(l => l.id),
      `تم تسجيل تناول ${newLogs.length} أدوية معاً`
    );
  };

  const handleUndoDoses = (logIds: string[]) => {
    const idSet = new Set(logIds);
    const logsToUndo = doseLogs.filter(l => idSet.has(l.id));
    if (logsToUndo.length === 0) return;

    // Restore stock for any taken logs being undone
    const restoreMap = new Map<string, number>();
    for (const l of logsToUndo) {
      if (l.status === 'taken') {
        const med = medications.find(m => m.id === l.medicationId);
        if (med) {
          restoreMap.set(med.id, (restoreMap.get(med.id) || 0) + (med.doseCount || 1));
        }
      }
    }

    if (restoreMap.size > 0) {
      const updatedMeds = medications.map(m => {
        const add = restoreMap.get(m.id);
        return add ? { ...m, stock: m.stock + add } : m;
      });
      setMedications(updatedMeds);
      saveStoredMedications(updatedMeds);
    }

    const updatedLogs = doseLogs.filter(l => !idSet.has(l.id));
    setDoseLogs(updatedLogs);
    saveStoredDoseLogs(updatedLogs);
    if (undoToast && undoToast.logIds.some(id => idSet.has(id))) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setUndoToast(null);
    }
  };

  const handleDeleteLog = (logId: string) => {
    handleUndoDoses([logId]);
  };

  // Alarm action handlers
  const handleAlarmTake = (medId: string, time: string) => {
    handleTakeDose(medId, time, undefined, alarmDose?.scheduledDate);
    setAlarmDose(null);
  };

  const handleAlarmSnooze = (medId: string, time: string, minutes: number = 10) => {
    const scheduledDate = alarmDose?.scheduledDate || toLocalDateStr();
    setAlarmDose(null);
    const med = medications.find(m => m.id === medId);
    // Real Android alarm: still rings if the app is closed during the snooze
    if (med) scheduleNativeSnooze(med, { medicationId: medId, scheduledTime: time, scheduledDate }, minutes);
    setSnoozeToast({
      message: `تم تأجيل تنبيه "${med?.name || 'الدواء'}" لمدة ${minutes} دقائق بنجاح.`,
    });
    setTimeout(() => {
      setSnoozeToast(null);
    }, 4500);

    // Reschedule reminder after the chosen minutes
    setTimeout(() => {
      const currentMed = medicationsRef.current.find(m => m.id === medId);
      if (currentMed) {
        enqueueAlarms([{ medication: currentMed, scheduledTime: time, scheduledDate }]);
      }
    }, minutes * 60 * 1000);
  };

  const handleAlarmMute = () => {
    setAlarmDose(null);
  };

  const handleTestFullScreenAlarm = () => {
    const med = medications[0] || {
      id: 'demo-med',
      name: 'أوجمنتين Augmentin',
      genericName: 'Amoxicillin + Clavulanic Acid',
      form: 'tablet',
      strengthAmount: 1000,
      strengthUnit: 'ملغ',
      doseCount: 1,
      times: ['08:00', '20:00'],
      instructions: 'after_meal',
      stock: 14,
      notes: 'تناول القرص بعد وجبة الطعام مباشرة مع كوب كامل من الماء',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setAlarmDose({
      medication: med,
      scheduledTime: med.times[0] || '08:00',
      scheduledDate: toLocalDateStr(),
    });
  };

  // Handlers for medication CRUD (Full Page)
  const handleOpenAddMedication = () => {
    setEditingMedication(null);
    setIsMedicationPageOpen(true);
  };

  const handleOpenEditMedication = (med: Medication) => {
    setEditingMedication(med);
    setIsMedicationPageOpen(true);
  };

  const handleSaveMedication = (med: Medication) => {
    const exists = medications.some(m => m.id === med.id);
    let updated: Medication[];
    if (exists) {
      updated = medications.map(m => (m.id === med.id ? med : m));
    } else {
      updated = [...medications, med];
    }
    setMedications(updated);
    saveStoredMedications(updated);
    setIsMedicationPageOpen(false);
    setEditingMedication(null);
  };

  const handleRefillStock = (medId: string, amount: number) => {
    const updated = medications.map(m =>
      m.id === medId ? { ...m, stock: m.stock + amount } : m
    );
    setMedications(updated);
    saveStoredMedications(updated);
  };

  const confirmDeleteMedication = () => {
    if (!deleteConfirmMedId) return;
    const updated = medications.filter(m => m.id !== deleteConfirmMedId);
    setMedications(updated);
    saveStoredMedications(updated);
    setDeleteConfirmMedId(null);
  };

  // Handle Profile Save
  const handleSaveProfile = (updatedProfile: UserProfile) => {
    setUserProfile(updatedProfile);
    saveStoredUserProfile(updatedProfile);
    applyTheme(updatedProfile.theme || 'light');
    applyFontSize(updatedProfile.fontSize || 'normal');
  };

  // Open Image Preview only (not opening account)
  const handleOpenImagePreview = (url?: string) => {
    setPreviewImageUrl(url || userProfile.avatarUrl);
    setIsImagePreviewOpen(true);
  };

  const handleAddVital = (reading: VitalReading) => {
    const updated = [reading, ...vitals];
    setVitals(updated);
    saveStoredVitals(updated);
  };

  const handleDeleteVital = (id: string) => {
    const updated = vitals.filter(v => v.id !== id);
    setVitals(updated);
    saveStoredVitals(updated);
  };

  // Handle restore from Google Drive or local backup file
  const handleRestoreData = (
    newMeds: Medication[],
    newLogs: DoseLog[],
    restoredProfile?: UserProfile,
    restoredVitals?: VitalReading[]
  ) => {
    setMedications(newMeds);
    saveStoredMedications(newMeds);
    setDoseLogs(newLogs);
    saveStoredDoseLogs(newLogs);
    if (restoredProfile) {
      handleSaveProfile(restoredProfile);
    }
    if (restoredVitals) {
      setVitals(restoredVitals);
      saveStoredVitals(restoredVitals);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-['Cairo',sans-serif] selection:bg-teal-500 selection:text-white transition-colors duration-200">
      {/* Top Snooze Notification Toast */}
      {snoozeToast && (
        <div className="fixed top-4 inset-x-4 z-50 max-w-md mx-auto p-4 rounded-2xl bg-amber-500 text-slate-950 font-bold shadow-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300 border border-amber-300">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">⏰</span>
            <span className="text-xs sm:text-sm">{snoozeToast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSnoozeToast(null)}
            className="p-1 rounded-lg hover:bg-black/10 text-xs cursor-pointer font-bold"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Bottom Undo Snackbar after taking or skipping a dose */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 inset-x-4 z-50 max-w-md mx-auto px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white font-bold shadow-2xl flex items-center justify-between gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          <span className="text-xs sm:text-sm truncate">{undoToast.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleUndoDoses(undoToast.logIds)}
              className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black transition-colors cursor-pointer"
            >
              تراجع
            </button>
            <button
              type="button"
              onClick={() => setUndoToast(null)}
              className="p-1 rounded-lg hover:bg-white/10 text-xs text-slate-300 cursor-pointer"
              aria-label="إغلاق"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Top Header shown on other tabs (hidden on today and account which have their own headers) */}
      {activeTab !== 'today' && activeTab !== 'account' && (
        <TopHeader
          userProfile={userProfile}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenDriveModal={() => setIsDriveModalOpen(true)}
          isDriveConnected={isDriveConnected}
          onOpenImagePreview={() => handleOpenImagePreview(userProfile.avatarUrl)}
          onOpenSettings={() => setActiveTab('account')}
        />
      )}

      {/* Main Content Area: Protected by pb-safe-content against Android system button collision */}
      <main className={`flex-1 w-full mx-auto pb-safe-content ${hasOwnTopHeader ? '' : 'pt-safe-top '}${activeTab === 'today' && !isMedicationPageOpen ? '' : 'max-w-7xl px-4 sm:px-6 lg:px-8 py-3 sm:py-5'}`}>
        {/* Secondary screens load on first use (smaller start-up bundle) */}
        <Suspense fallback={<div className="py-16 flex justify-center" aria-busy="true"><div className="w-8 h-8 rounded-full border-4 border-teal-200 border-t-teal-600 animate-spin" /></div>}>
        {/* Full-Page Add/Edit Medication View */}
        {isMedicationPageOpen ? (
          <AddEditMedicationPage
            onBack={() => {
              setIsMedicationPageOpen(false);
              setEditingMedication(null);
            }}
            onSave={handleSaveMedication}
            existingMedication={editingMedication}
            currentMedications={medications}
          />
        ) : (
          <>
            {activeTab === 'today' && (
              <TodaySchedule
                medications={medications}
                doseLogs={doseLogs}
                onTakeDose={handleTakeDose}
                onTakeGroup={handleTakeGroup}
                onSkipDose={handleSkipDose}
                onGoToMedications={() => setActiveTab('medications')}
                onAddMedication={handleOpenAddMedication}
                onOpenVitals={() => {
                  setHistoryInitialSection('vitals');
                  setActiveTab('history');
                }}
                onRefillStock={handleRefillStock}
                userProfile={userProfile}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                onOpenDriveModal={() => setIsDriveModalOpen(true)}
                isDriveConnected={isDriveConnected}
                onOpenImagePreview={() => handleOpenImagePreview(userProfile.avatarUrl)}
                onOpenSettings={() => setActiveTab('account')}
              />
            )}

            {activeTab === 'history' && (
              <HistoryTracker
                medications={medications}
                doseLogs={doseLogs}
                vitals={vitals}
                initialSection={historyInitialSection}
                onDeleteLog={handleDeleteLog}
                onAddVital={handleAddVital}
                onDeleteVital={handleDeleteVital}
              />
            )}

            {activeTab === 'safety' && (
              <SafetyAndInteractionsView medications={medications} />
            )}

            {activeTab === 'medications' && (
              <MedicationList
                medications={medications}
                onEditMedication={handleOpenEditMedication}
                onDeleteMedication={medId => setDeleteConfirmMedId(medId)}
                onRefillStock={handleRefillStock}
                onOpenAddPage={handleOpenAddMedication}
              />
            )}

            {activeTab === 'account' && (
              <AccountProfileView
                userProfile={userProfile}
                medications={medications}
                doseLogs={doseLogs}
                vitals={vitals}
                onRestoreData={handleRestoreData}
                onSaveProfile={handleSaveProfile}
                onOpenDriveModal={() => setIsDriveModalOpen(true)}
                isDriveConnected={isDriveConnected}
                onOpenImagePreview={handleOpenImagePreview}
                onExit={() => setActiveTab('today')}
              />
            )}
          </>
        )}
        </Suspense>
      </main>

      {/* Fixed Bottom Navigation Bar with 'حسابي' */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={tab => {
          setIsMedicationPageOpen(false);
          if (tab === 'history') setHistoryInitialSection('logs');
          setActiveTab(tab);
        }}
        pendingDosesCount={pendingDosesCount}
        safetyAlertsCount={safetyAlertsCount}
        medicationsCount={medications.length}
        userProfile={userProfile}
      />

      {/* Alarm: full screen ("sound + full screen") or a top banner (sound / sound + vibration) */}
      {alertSettings.fullScreen ? (
        <FullScreenAlarmModal
          isOpen={!!alarmDose}
          medication={alarmDose?.medication || null}
          scheduledTime={alarmDose?.scheduledTime || ''}
          ringtone={alertSettings.tone}
          ringSeconds={alertSettings.ringSeconds}
          vibrate={alertSettings.vibrate}
          ringKey={String(alarmSerial)}
          defaultSnoozeMinutes={userProfile.defaultSnoozeMinutes ?? 10}
          onTake={handleAlarmTake}
          onSnooze={handleAlarmSnooze}
          onMute={handleAlarmMute}
        />
      ) : (
        <AlarmBanner
          isOpen={!!alarmDose}
          medication={alarmDose?.medication || null}
          scheduledTime={alarmDose?.scheduledTime || ''}
          ringtone={alertSettings.tone}
          ringSeconds={alertSettings.ringSeconds}
          vibrate={alertSettings.vibrate}
          ringKey={String(alarmSerial)}
          defaultSnoozeMinutes={userProfile.defaultSnoozeMinutes ?? 10}
          onTake={handleAlarmTake}
          onSnooze={handleAlarmSnooze}
          onMute={handleAlarmMute}
        />
      )}

      {/* Profile Image Full Preview Modal (Only opens photo, not account) */}
      <ImagePreviewModal
        isOpen={isImagePreviewOpen}
        onClose={() => setIsImagePreviewOpen(false)}
        imageUrl={previewImageUrl}
        userName={userProfile.name}
      />

      {/* Google Drive Sync Modal */}
      <GoogleDriveModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        medications={medications}
        doseLogs={doseLogs}
        userProfile={userProfile}
        vitals={vitals}
        onRestoreData={handleRestoreData}
      />

      {/* Delete Medication Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deleteConfirmMedId}
        variant="danger"
        title="تأكيد حذف الدواء"
        description={`هل أنت متأكد من حذف الدواء "${medications.find(m => m.id === deleteConfirmMedId)?.name}" من جدولك؟ لن يتم حذف سجل الجرعات السابقة التي تناولتها.`}
        confirmLabel="حذف الدواء"
        cancelLabel="إلغاء"
        onConfirm={confirmDeleteMedication}
        onCancel={() => setDeleteConfirmMedId(null)}
      />

      {/* Smart Low-Stock Alert Modal (< 3 doses remaining) */}
      <SmartLowStockModal
        isOpen={!!smartLowStockAlert}
        onClose={() => setSmartLowStockAlert(null)}
        medication={smartLowStockAlert?.medication || null}
        remainingDoses={smartLowStockAlert?.remainingDoses || 0}
        onRefill={(medId, amount) => {
          handleRefillStock(medId, amount);
          setSmartLowStockAlert(null);
        }}
      />
    </div>
  );
}
