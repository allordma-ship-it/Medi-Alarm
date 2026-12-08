import React, { useState, useMemo, useEffect } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Check, 
  Utensils, 
  Package, 
  Calendar as CalendarIcon, 
  PartyPopper,
  User,
  Cloud,
  Volume2,
  VolumeX,
  AlertTriangle,
  Copy,
  ShoppingBag,
  Plus,
  Timer,
  Bell,
  Settings
} from 'lucide-react';
import confetti from 'canvas-confetti';

/**
 * Own confetti instance without the Web Worker: in the Android WebView the
 * worker could stop mid-animation and leave the fireworks frozen on screen.
 */
const celebrate = confetti.create(undefined, { useWorker: false, resize: true, disableForReducedMotion: true });
let celebrationCleanup: ReturnType<typeof setTimeout> | undefined;
import type { Medication, DoseLog, UserProfile } from '../types/medication';
import { soundService } from '../services/sound';
import { SmartLowStockModal } from './SmartLowStockModal';
import { AppIcon } from './AppIcon';
import { AlarmClock3D, Calendar3D, Capsule3D, Clock3D, Gear3D, Hourglass3D, Speaker3D, Warning3D } from './Icon3D';
import { toLocalDateStr, daysAgoStr, isScheduledOn } from '../utils/date';
import { uiLocale, isEnglish } from '../i18n';

interface TodayScheduleProps {
  medications: Medication[];
  doseLogs: DoseLog[];
  onTakeDose: (medicationId: string, scheduledTime: string, notes?: string) => void;
  onTakeGroup?: (items: Array<{ medicationId: string; scheduledTime: string }>, dateOverride?: string) => void;
  onSkipDose: (medicationId: string, scheduledTime: string, reason: string) => void;
  onGoToMedications: () => void;
  onAddMedication?: () => void;
  onRefillStock?: (medId: string, amount: number) => void;
  userProfile: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenDriveModal: () => void;
  isDriveConnected: boolean;
  onOpenImagePreview?: () => void;
  onTestAlarm?: () => void;
  onOpenSettings?: () => void;
}

// Distinct SVG icons for tablet vs capsule
const RenderMedFormIcon = ({ form }: { form: string }) => {
  if (form === 'tablet' || form === 'capsule') return <Capsule3D className="w-7 h-7 shrink-0" />;
  switch (form) {
    case 'tablet':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="9" stroke="currentColor" />
          <line x1="12" y1="3" x2="12" y2="21" stroke="currentColor" />
        </svg>
      );
    case 'capsule':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)" />
          <line x1="8" y1="8" x2="16" y2="16" />
        </svg>
      );
    case 'syrup':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M10 2v3m4-3v3M8 5h8v2a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V5z" />
          <rect x="6" y="9" width="12" height="13" rx="2" />
          <line x1="6" y1="15" x2="18" y2="15" />
        </svg>
      );
    case 'drops':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
      );
    case 'injection':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m18 2 4 4M17 7l3-3M19 9l-8.5 8.5a2.12 2.12 0 0 1-1.5.62H5v-4a2.12 2.12 0 0 1 .62-1.5L14.12 4.12M9 11l4 4M5 19l-3 3" />
        </svg>
      );
    case 'inhaler':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M7 16a4 4 0 0 1 4-4h6a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H11a4 4 0 0 1-4-4Z" />
          <path d="M11 12V4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v8" />
        </svg>
      );
    case 'cream':
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="m19 14-6 6a2 2 0 0 1-2.83 0L3.5 13.33a2 2 0 0 1 0-2.83L10 4" />
          <path d="M14 8l6 6" />
          <path d="M18 4l2 2" />
        </svg>
      );
    default:
      return (
        <svg className="w-5 h-5 text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
  }
};

const getFormArabicLabel = (form: string) => {
  switch (form) {
    case 'tablet': return 'قرص';
    case 'capsule': return 'كبسولة';
    case 'syrup': return 'شراب';
    case 'drops': return 'قطرات';
    case 'injection': return 'حقنة';
    case 'inhaler': return 'بخاخ';
    case 'cream': return 'مرهم';
    default: return 'دواء';
  }
};

export const TodaySchedule: React.FC<TodayScheduleProps> = ({
  medications,
  doseLogs,
  onTakeDose,
  onTakeGroup,
  onSkipDose,
  onGoToMedications,
  onAddMedication,
  onRefillStock,
  userProfile,
  soundEnabled,
  onToggleSound,
  onOpenDriveModal,
  isDriveConnected,
  onOpenImagePreview,
  onTestAlarm,
  onOpenSettings,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>('all');
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [skipModalItem, setSkipModalItem] = useState<{ medId: string; time: string; medName: string } | null>(null);
  const [skipReason, setSkipReason] = useState('أمر الطبيب / استشارة صيدلي');
  const [copiedMedId, setCopiedMedId] = useState<string | null>(null);
  const [selectedLowStockMed, setSelectedLowStockMed] = useState<Medication | null>(null);

  // Smart Low-Stock Detection: Alert when less than 3 doses remain in stock (< 3 جرعات)
  const lowStockMeds = useMemo(() => {
    return medications.filter(med => {
      const doseCount = med.doseCount || 1;
      const remainingDoses = Math.floor(med.stock / doseCount);
      return remainingDoses < 3;
    });
  }, [medications]);

  const handleCopyPharmacyOrder = (med: Medication) => {
    const text = isEnglish()
      ? `Hello, I would like to order a new pack of:
- Name: ${med.name} ${med.genericName ? `(${med.genericName})` : ''}
- Strength: ${med.strengthAmount} ${med.strengthUnit}
- Quantity: one full pack`
      : `السلام عليكم، أود طلب عبوة جديدة من دواء:
- الاسم: ${med.name} ${med.genericName ? `(${med.genericName})` : ''}
- العيار: ${med.strengthAmount} ${med.strengthUnit}
- الكمية المطلوبة: عبوة كاملة`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedMedId(med.id);
      setTimeout(() => setCopiedMedId(null), 3000);
    }
  };


  // Live 1-second timer state for real-time countdown
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Follows the live clock (the app may stay open in the background for hours)
  const currentHour = currentTime.getHours();
  const greeting = useMemo(() => {
    const hour = currentHour;
    // No name in the greeting (the name field was removed from settings)
    const suffix = '';
    if (hour >= 4 && hour < 12) {
      return `صباح الخير${suffix}`;
    } else if (hour >= 12 && hour < 17) {
      return `طاب يومك${suffix}`;
    } else {
      return `مساء الخير${suffix}`;
    }
  }, [userProfile.name, currentHour]);

  // Derived from the ticking clock so the schedule rolls over correctly at midnight
  const todayStr = toLocalDateStr(currentTime);
  const activeDateStr = selectedDateStr || todayStr;
  const isViewingToday = activeDateStr === todayStr;

  // Weekly calendar strip: 5 past days + today + tomorrow
  const weekDays = useMemo(() => {
    const offsets = [-5, -4, -3, -2, -1, 0, 1];
    return offsets.map(offset => {
      const d = new Date(currentTime);
      d.setDate(d.getDate() + offset);
      const dateKey = toLocalDateStr(d);
      const scheduledCount = medications.reduce(
        (sum, m) => (isScheduledOn(m, dateKey) ? sum + m.times.length : sum),
        0
      );
      const takenCount = doseLogs.filter(
        l => l.scheduledDate === dateKey && l.status === 'taken'
      ).length;
      const status: 'done' | 'partial' | 'none' =
        scheduledCount === 0
          ? 'none'
          : takenCount >= scheduledCount
          ? 'done'
          : takenCount > 0
          ? 'partial'
          : 'none';
      return {
        dateKey,
        dayNum: d.getDate(),
        weekdayShort: d.toLocaleDateString(uiLocale(), { weekday: 'short' }),
        isToday: offset === 0,
        status,
      };
    });
  }, [currentTime, medications, doseLogs]);

  const currentTotalSeconds = useMemo(() => {
    return currentTime.getHours() * 3600 + currentTime.getMinutes() * 60 + currentTime.getSeconds();
  }, [currentTime]);

  const currentTimeStr = useMemo(() => {
    return `${String(currentTime.getHours()).padStart(2, '0')}:${String(currentTime.getMinutes()).padStart(2, '0')}`;
  }, [currentTime]);

  const asNeededMeds = useMemo(
    () =>
      medications.filter(
        m => m.frequency === 'as_needed' && (!m.startDate || activeDateStr >= m.startDate) && (!m.endDate || activeDateStr <= m.endDate)
      ),
    [medications, activeDateStr]
  );

  // Compute all scheduled slots for the active day based on active medications
  const allTodaySlots = useMemo(() => {
    const rawSlots: Array<{
      medication: Medication;
      time: string;
      log?: DoseLog;
      isDue: boolean;
      isPast: boolean;
      timingState: 'due_now' | 'delayed' | 'upcoming';
      period: 'morning' | 'afternoon' | 'evening' | 'night';
      diffSeconds: number;
      diffMinutes: number;
      timerString: string;
      remainingText: string;
      progressPercent: number;
      isApproaching: boolean;
    }> = [];

    for (const med of medications) {
      // "As needed" medications have no fixed times, so they never appear as due/overdue
      if (!isScheduledOn(med, activeDateStr)) continue;
      for (const time of med.times) {
        const existingLog = doseLogs.find(
          l => l.medicationId === med.id && l.scheduledDate === activeDateStr && l.scheduledTime === time
        );

        const [hStr, mStr] = time.split(':');
        const hour = parseInt(hStr, 10);
        const minutes = parseInt(mStr, 10);
        const slotTotalSeconds = hour * 3600 + minutes * 60;

        let period: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning';
        if (hour >= 5 && hour < 12) period = 'morning';
        else if (hour >= 12 && hour < 17) period = 'afternoon';
        else if (hour >= 17 && hour < 21) period = 'evening';
        else period = 'night';

        const diffSeconds = slotTotalSeconds - currentTotalSeconds;
        const diffMinutes = Math.floor(diffSeconds / 60);

        let timingState: 'due_now' | 'delayed' | 'upcoming' = 'upcoming';

        if (diffSeconds <= 0 && diffSeconds >= -45 * 60) {
          timingState = 'due_now';
        } else if (diffSeconds < -45 * 60) {
          timingState = 'delayed';
        } else {
          timingState = 'upcoming';
        }

        const isPast = time < currentTimeStr;
        const isDue = timingState === 'due_now';

        const remMinutes = Math.max(0, Math.floor(diffSeconds / 60));
        const remSeconds = Math.max(0, diffSeconds % 60);
        const timerString = `${String(remMinutes).padStart(2, '0')}:${String(remSeconds).padStart(2, '0')}`;

        let remainingText = '';
        if (diffSeconds <= 0) {
          remainingText = 'حان الموعد الآن';
        } else if (remMinutes < 1) {
          remainingText = 'أقل من دقيقة متبقية';
        } else if (remMinutes === 1) {
          remainingText = 'دقيقة واحدة فقط';
        } else if (remMinutes === 2) {
          remainingText = 'دقيقتان فقط';
        } else if (remMinutes <= 10) {
          remainingText = `${remMinutes} دقائق متبقية`;
        } else if (remMinutes < 60) {
          remainingText = `${remMinutes} دقيقة متبقية`;
        } else {
          const h = Math.floor(remMinutes / 60);
          const m = remMinutes % 60;
          remainingText = `${remMinutes} دقيقة (${h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : `${h} ساعات`}${m > 0 ? ` و ${m} دقيقة` : ''})`;
        }

        // Countdown progress window (2 hours / 7200s)
        const countdownWindow = 7200;
        const elapsed = countdownWindow - Math.max(0, Math.min(countdownWindow, diffSeconds));
        const progressPercent = Math.max(6, Math.min(100, Math.round((elapsed / countdownWindow) * 100)));

        rawSlots.push({
          medication: med,
          time,
          log: existingLog,
          isDue,
          isPast,
          timingState,
          period,
          diffSeconds,
          diffMinutes,
          timerString,
          remainingText,
          progressPercent,
          isApproaching: false,
        });
      }
    }

    rawSlots.sort((a, b) => a.time.localeCompare(b.time));

    // Identify approaching slots:
    // Any uncompleted upcoming slot with diffSeconds > 0 and diffMinutes <= 120 (within 2 hours)
    // If none are within 120 min, also mark the earliest pending upcoming slot of today
    const uncompletedUpcoming = rawSlots.filter(s => !s.log && s.diffSeconds > 0);
    const hasWithin120 = uncompletedUpcoming.some(s => s.diffMinutes <= 120);

    return rawSlots.map(slot => {
      let isApproaching = false;
      if (!slot.log && slot.diffSeconds > 0) {
        if (slot.diffMinutes <= 120) {
          isApproaching = true;
        } else if (!hasWithin120 && uncompletedUpcoming.length > 0 && uncompletedUpcoming[0] === slot) {
          isApproaching = true;
        }
      }
      return {
        ...slot,
        isApproaching,
      };
    });
  }, [medications, doseLogs, activeDateStr, currentTotalSeconds, currentTimeStr]);

  // Weekly Adherence calculation
  const { weeklyAdherence, weeklyDosesTaken, weeklyDosesTotal } = useMemo(() => {
    // Last 7 days including today
    const weekDates = Array.from({ length: 7 }, (_, i) => daysAgoStr(i));
    const oldestDate = weekDates[6];
    const weekLogs = doseLogs.filter(l => l.scheduledDate >= oldestDate);
    const taken = weekLogs.filter(l => l.status === 'taken').length;
    // Expected doses: only days on which each medication is actually scheduled
    const expected = medications.reduce(
      (sum, m) => sum + weekDates.filter(d => isScheduledOn(m, d)).length * m.times.length,
      0
    );
    const totalWeeklyExpected = Math.max(1, expected);
    const percent = Math.min(100, Math.round((taken / totalWeeklyExpected) * 100));
    return {
      weeklyAdherence: percent,
      weeklyDosesTaken: taken,
      weeklyDosesTotal: totalWeeklyExpected,
    };
  }, [doseLogs, medications]);

  // Daily Adherence calculation (fills horizontally across the day)
  const { dailyAdherence, todayTakenCount, todayTotalCount } = useMemo(() => {
    const total = allTodaySlots.length;
    const taken = allTodaySlots.filter(s => s.log?.status === 'taken').length;
    const percent = total > 0 ? Math.round((taken / total) * 100) : 100;
    return {
      dailyAdherence: percent,
      todayTakenCount: taken,
      todayTotalCount: total,
    };
  }, [allTodaySlots]);

  // Once taken or skipped, the dose disappears from Today's main list into History
  const pendingSlots = useMemo(() => {
    return allTodaySlots.filter(s => !s.log);
  }, [allTodaySlots]);

  // Approaching slots for countdown spotlight banner
  const approachingSlots = useMemo(() => {
    return pendingSlots.filter(s => s.isApproaching && s.timingState === 'upcoming');
  }, [pendingSlots]);

  const allCompletedToday = allTodaySlots.length > 0 && pendingSlots.length === 0;

  const handleTake = (medId: string, time: string) => {
    soundService.playSuccessChime();
    try {
      celebrate({
        particleCount: 70,
        spread: 80,
        ticks: 160,
        origin: { y: 0.6 },
        colors: ['#00897B', '#14A396', '#3DB8AE', '#F7A486', '#F6C36A'],
      });
      // Safety net: never leave particles on screen, whatever happens to the animation
      clearTimeout(celebrationCleanup);
      celebrationCleanup = setTimeout(() => celebrate.reset(), 3500);
    } catch (e) {
      // ignore
    }
    onTakeDose(medId, time);
  };

  const handleConfirmSkip = () => {
    if (!skipModalItem) return;
    onSkipDose(skipModalItem.medId, skipModalItem.time, skipReason);
    setSkipModalItem(null);
  };

  const getFoodInstructionLabel = (inst: string) => {
    switch (inst) {
      case 'after_meal': return 'بعد الأكل';
      case 'before_meal': return 'قبل الأكل';
      case 'with_meal': return 'مع الوجبة';
      case 'empty_stomach': return 'على الريق';
      default: return 'في أي وقت';
    }
  };

  const formatDisplayTime = (time: string) => {
    const [hStr, mStr] = time.split(':');
    let h = parseInt(hStr, 10);
    const suffix = h >= 12 ? 'م' : 'ص';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return `${String(h).padStart(2, '0')}:${mStr} ${suffix}`;
  };

  const periodSections = useMemo(() => {
    const periods: Array<{ id: 'morning' | 'afternoon' | 'evening' | 'night'; title: string }> = [
      { id: 'morning', title: 'فترة الصباح' },
      { id: 'afternoon', title: 'فترة الظهيرة' },
      { id: 'evening', title: 'فترة المساء' },
      { id: 'night', title: 'فترة الليل' },
    ];

    if (selectedPeriod !== 'all') {
      const p = periods.find(item => item.id === selectedPeriod);
      return p ? [p] : periods;
    }
    return periods;
  }, [selectedPeriod]);

  const renderCard = (slot: typeof allTodaySlots[0]) => {
    const isLowStock = slot.medication.stock <= slot.medication.lowStockThreshold;
    const formLabel = getFormArabicLabel(slot.medication.form);

    return (
      <div
        key={`${slot.medication.id}-${slot.time}`}
        className="rounded-3xl p-5 ps-6 bg-surface border border-line shadow-[0_2px_6px_rgba(15,23,42,0.06)] hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between"
      >
        {/* 4dp status bar on the start edge (right in RTL): amber overdue · emerald taken · blue due/soon */}
        <div
          className="absolute inset-y-0 start-0 w-1"
          style={{
            backgroundColor: slot.log?.status === 'taken'
              ? 'var(--color-taken)'
              : slot.timingState === 'delayed'
              ? 'var(--color-overdue)'
              : slot.isDue || slot.isApproaching
              ? 'var(--color-teal-600)'
              : 'var(--color-line)',
          }}
        />

        <div className="space-y-4">
          {/* Row 1: Time on right ↔ Status on left */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Clock3D className="w-8 h-8 shrink-0" />
              <span className="font-mono text-base font-black text-slate-900 dark:text-white tracking-tight">
                {formatDisplayTime(slot.time)}
              </span>
            </div>

            <div>
              {slot.timingState === 'due_now' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-600 text-white shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>في موعدها (حان الآن)</span>
                </span>
              )}
              {slot.timingState === 'delayed' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-700/40 dark:border-amber-500/40">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                  <span>متأخرة عن الموعد</span>
                </span>
              )}
              {slot.timingState === 'upcoming' && (
                slot.isApproaching ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-700/40 dark:border-amber-500/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                    <span>متبقي {slot.diffMinutes} دقيقة</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-chip text-chip-fg">
                    <span>موعد قادم</span>
                  </span>
                )
              )}
            </div>
          </div>

          {/* Row 2: Medication name on right ↔ Fixed form icon on left */}
          <div className="flex items-center justify-between gap-3 min-h-[44px]">
            <div className="min-w-0 flex-1">
              <h4 className="font-black text-slate-900 dark:text-white text-lg leading-tight truncate">
                {slot.medication.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-0.5 truncate">
                {slot.medication.genericName || 'دواء مسجل'}
              </p>
            </div>

            <div className="w-28 h-9 flex items-center justify-center gap-1.5 px-2 bg-chip rounded-xl text-xs font-bold text-chip-fg shrink-0 [&_svg]:text-chip-fg">
              <RenderMedFormIcon form={slot.medication.form} />
              <span className="truncate">{formLabel}</span>
            </div>
          </div>

          {/* Row 3: Dosage on right ↔ Food instructions on left */}
          <div className="flex items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex items-center gap-1 text-chip-fg font-semibold bg-chip px-2.5 py-1 rounded-lg">
              <span>الجرعة:</span>
              <span className="font-mono text-slate-900 dark:text-slate-100 font-bold">
                {slot.medication.doseCount} × {slot.medication.strengthAmount} {slot.medication.strengthUnit}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-chip-fg bg-chip px-2.5 py-1 rounded-lg">
              <Utensils className="w-3 h-3" />
              <span className="font-medium">{getFoodInstructionLabel(slot.medication.instructions)}</span>
            </div>
          </div>

          {/* Visual Live Countdown Timer for Approaching Dose */}
          {slot.isApproaching && slot.timingState === 'upcoming' && (
            <div className="rounded-2xl p-3.5 bg-chip border border-line space-y-2.5 animate-in fade-in duration-300">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative flex items-center justify-center w-9 h-9 shrink-0">
                    <AlarmClock3D className="w-7 h-7" />
                    <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3DB8AE] opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#3DB8AE]"></span>
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <span>اقترب موعد الجرعة</span>
                      <span className="text-[9px] bg-[#3DB8AE]/25 text-[#007A78] dark:text-[#3DB8AE] px-1.5 py-0.2 rounded-md font-bold">
                        مؤقت تنازلي
                      </span>
                    </span>
                    <div className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1 mt-0.5 truncate">
                      <span className="text-slate-500 dark:text-slate-400 font-semibold text-[11px]">متبقي:</span>
                      <span className="text-[#00897B] dark:text-[#3DB8AE] font-black">
                        {slot.remainingText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Digital Countdown Clock: mm:ss */}
                <div className="flex flex-col items-end shrink-0">
                  <div className="timer-3d px-3 py-1 rounded-xl text-white font-mono font-black text-xs sm:text-sm tracking-widest flex items-center gap-1.5">
                    <span className="text-xs">⏱️</span>
                    <span>{slot.timerString}</span>
                  </div>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold mt-0.5 font-mono">
                    {slot.diffMinutes} دقيقة متبقية
                  </span>
                </div>
              </div>

              {/* Smooth Progress Meter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3DB8AE] animate-pulse" />
                    <span>الوقت المتبقي حتى الموعد</span>
                  </span>
                  <span className="font-mono text-[#00897B] dark:text-[#3DB8AE] font-bold">
                    {slot.diffMinutes} دقيقة
                  </span>
                </div>
                <div className="h-1.5 sm:h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 p-0.2">
                  <div
                    className="h-full bg-mint rounded-full transition-all duration-1000 ease-linear"
                    style={{ width: `${slot.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Smart Stock Warning */}
          {(() => {
            const doseCount = slot.medication.doseCount || 1;
            const remainingDoses = Math.floor(slot.medication.stock / doseCount);
            const isCriticalLow = remainingDoses < 3;

            if (isCriticalLow) {
              return (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs shadow-2xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Warning3D className="w-6 h-6 shrink-0" />
                    <span className="font-bold truncate text-[11px] sm:text-xs">
                      تذكير ذكي: متبقي أقل من 3 جرعات ({remainingDoses <= 0 ? 'نفد المخزون' : remainingDoses === 1 ? 'جرعة واحدة فقط' : 'جرعتان فقط'}) — اطلب عبوة الآن!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLowStockMed(slot.medication)}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] shrink-0 transition-colors cursor-pointer shadow-xs"
                    title="طلب عبوة جديدة وإعادة التعبئة"
                  >
                    + طلب عبوة
                  </button>
                </div>
              );
            }

            if (isLowStock) {
              return (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
                  <Package className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>المخزون قارب على النفاد (متبقي {slot.medication.stock} وحدة)</span>
                </div>
              );
            }

            return null;
          })()}
        </div>

        {/* Row 4: Take Dose (ActionGreen) · Skip (neutral outline) */}
        <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleTake(slot.medication.id, slot.time)}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-action hover:bg-action-hover text-white rounded-2xl font-bold text-xs sm:text-sm shadow-xs active:scale-[0.98] transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>أخذت الجرعة</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSkipModalItem({
                medId: slot.medication.id,
                time: slot.time,
                medName: slot.medication.name,
              })
            }
            className="py-3 px-5 border border-slate-300 dark:border-line text-muted hover:bg-chip active:scale-[0.98] rounded-2xl font-bold text-xs sm:text-sm transition-all cursor-pointer"
          >
            تخطي
          </button>
        </div>
      </div>
    );
  };

  const dayNameStr = currentTime.toLocaleDateString(uiLocale(), { weekday: 'long' });
  const dateStr = currentTime.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="pb-safe-content">
      {/* 
        Full-Width Top Header:
        - In Light Mode: Green gradient header matching exact primary blue (#00897B)
        - In Dark Mode: Seamlessly dark like rest of dark mode (بوضع الليلي بيروح اللون الاخضر بالرئيسية بيصير متل باقي الوضع الليلي)
      */}
      <div className="w-full header-3d bg-gradient-to-b from-[#0A9C90] to-[#007A78] dark:from-[#0B3F3D] dark:to-[#0A2E2D] text-white shadow-md border-b-2 border-teal-950/30 dark:border-slate-800 pt-[max(0.75rem,env(safe-area-inset-top,0px))] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-3 sm:pt-2.5 sm:pb-3.5">
          {/* Row 1: Profile info, App Icon & Quick tools */}
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/20 dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              {/* App Official Icon */}
              {/* Thin light ring separates the blue icon from the blue header */}
              <AppIcon size="md" className="ring-2 ring-white/50 dark:ring-0 rounded-[24%]" />

              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-1.5 truncate">
                  <span>{greeting}</span>
                  <span className="text-lg">👋</span>
                </h1>
              </div>
            </div>

            {/* Quick Tools: Sound Toggle & Settings */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleSound}
                className="p-1.5 rounded-xl bg-white dark:bg-white/10 border border-white dark:border-white/10 transition-colors cursor-pointer"
                title={soundEnabled ? 'كتم التنبيهات الصوتية' : 'تفعيل التنبيهات الصوتية'}
              >
                {soundEnabled ? (
                  <Speaker3D className="w-7 h-7" />
                ) : (
                  <Speaker3D muted className="w-6 h-6" />
                )}
              </button>

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="p-1.5 rounded-xl bg-white dark:bg-white/10 border border-white dark:border-white/10 transition-all cursor-pointer active:scale-95"
                  title="إعدادات الحساب"
                >
                  <Gear3D className="w-6 h-6" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Two Compact Tiles across width with same height as daily adherence */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full mt-2">
            {/* Tile 1: Date & Day */}
            <div className="bg-white dark:bg-white/10 rounded-xl px-2.5 sm:px-3.5 py-1.5 shadow-sm border border-white/70 dark:border-white/10 flex items-center justify-between min-h-[38px] sm:min-h-[42px] transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar3D className="w-7 h-7 shrink-0" />
                <span className="font-black text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                  {dayNameStr}
                </span>
              </div>
              <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold truncate shrink-0">
                {dateStr}
              </span>
            </div>

            {/* Tile 2: Weekly Adherence */}
            <div className="bg-white dark:bg-white/10 rounded-xl px-2.5 sm:px-3.5 py-1.5 shadow-sm border border-white/70 dark:border-white/10 flex items-center justify-between min-h-[38px] sm:min-h-[42px] transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                {/* Compact Donut gauge */}
                <div className="relative w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-100 dark:text-slate-700"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-mint transition-all duration-700 ease-out"
                      strokeDasharray={`${weeklyAdherence}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="absolute font-black text-[7px] sm:text-[8px] font-mono text-teal-700 dark:text-mint">
                    {weeklyAdherence}%
                  </span>
                </div>
                <span className="font-black text-slate-800 dark:text-slate-100 text-xs sm:text-sm truncate">
                  الالتزام الأسبوعي
                </span>
              </div>
              <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold truncate shrink-0">
                {weeklyDosesTaken} من {weeklyDosesTotal}
              </span>
            </div>
          </div>

          {/* Row 3: Daily Adherence Box underneath them */}
          <div className="w-full mt-2 bg-white dark:bg-white/10 border border-white/70 dark:border-white/10 rounded-xl px-2.5 sm:px-3.5 py-1.5 shadow-sm transition-colors">
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-emerald-950 dark:text-emerald-300 font-black text-[11px] sm:text-xs">الالتزام اليومي</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  {todayTakenCount} من {todayTotalCount} جرعة اليوم
                </span>
                <span className="font-black font-mono text-white bg-emerald-600 px-2 py-0.2 rounded text-[10px] sm:text-[11px] shadow-xs">
                  {dailyAdherence}%
                </span>
              </div>
            </div>

            {/* Horizontal Progress Bar filling horizontally */}
            <div className="h-1.5 sm:h-2 w-full bg-chip rounded-full overflow-hidden">
              <div
                className="h-full bg-mint rounded-full transition-all duration-700 ease-out"
                style={{ width: `${Math.max(todayTotalCount === 0 ? 100 : 0, dailyAdherence)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Schedule Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 pt-3 sm:pt-4">

      {/* Weekly Calendar Strip (5 past days + today + tomorrow) */}
      <div className="bg-surface rounded-2xl p-2.5 border border-line shadow-2xs space-y-2">
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weekDays.map(day => {
            const isSelected = day.dateKey === activeDateStr;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDateStr(day.isToday ? null : day.dateKey)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-teal-600 text-white shadow-sm'
                    : day.isToday
                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-chip'
                }`}
              >
                <span className={`text-[10px] font-bold truncate ${isSelected ? 'text-teal-100' : 'text-muted'}`}>
                  {day.weekdayShort}
                </span>
                <span className="text-sm font-black font-mono leading-tight mt-0.5">{day.dayNum}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-1 ${
                    day.status === 'done'
                      ? isSelected ? 'bg-emerald-200' : 'bg-emerald-500'
                      : day.status === 'partial'
                      ? isSelected ? 'bg-amber-200' : 'bg-amber-500'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {!isViewingToday && (
          <div className="flex items-center justify-between px-2 pt-1.5 border-t border-line text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">
              عرض جدول يوم: <span className="font-mono text-teal-700 dark:text-teal-300">{activeDateStr}</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedDateStr(null)}
              className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-bold text-[11px] hover:bg-teal-100 cursor-pointer"
            >
              العودة لليوم
            </button>
          </div>
        )}
      </div>

      {/* Smart Low-Stock Reminder Card (< 3 doses remaining) */}
      {lowStockMeds.length > 0 && (
        <div className="relative overflow-hidden bg-surface rounded-3xl p-4 sm:p-5 ps-5 sm:ps-6 border border-line border-s-4 border-s-overdue shadow-[0_2px_6px_rgba(15,23,42,0.06)] space-y-3 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 dark:bg-amber-900/50 border border-amber-400 dark:border-amber-700 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                <Warning3D className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    تذكير ذكي: اقتراب نفاد المخزون
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                    {lowStockMeds.length} {lowStockMeds.length === 1 ? 'دواء بحاجة لإعادة طلب' : 'أدوية بحاجة لإعادة طلب'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  تبقى أقل من 3 جرعات فقط في المخزون. احرص على طلب عبوات جديدة من الصيدلية لتفادي انقطاع العلاج.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToMedications}
              className="self-end sm:self-center text-xs font-bold text-amber-800 dark:text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>خزانة الأدوية ←</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {lowStockMeds.map(med => {
              const doseCount = med.doseCount || 1;
              const remainingDoses = Math.floor(med.stock / doseCount);
              const isZero = remainingDoses <= 0;

              return (
                <div
                  key={med.id}
                  className="bg-chip rounded-2xl p-3 border border-line flex flex-col justify-between gap-2.5 shadow-2xs hover:shadow-xs transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-1.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl shrink-0">
                        <RenderMedFormIcon form={med.form} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {med.name}
                        </h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {med.strengthAmount} {med.strengthUnit}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 ${
                        isZero
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                          : remainingDoses === 1
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                          : 'bg-yellow-100 dark:bg-yellow-950/60 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-800'
                      }`}
                    >
                      {isZero
                        ? 'نفد المخزون (0 جرعة)'
                        : remainingDoses === 1
                        ? 'متبقي جرعة واحدة فقط'
                        : 'متبقي جرعتان فقط'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleCopyPharmacyOrder(med)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      title="نسخ رسالة طلب الصيدلية"
                    >
                      {copiedMedId === med.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600 font-bold">تم النسخ!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-500" />
                          <span>نسخ طلب صيدلية</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedLowStockMed(med)}
                      className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 shadow-2xs"
                      title="طلب وتعبئة عبوة جديدة"
                    >
                      <Plus className="w-3 h-3" />
                      <span>طلب وتعبئة</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 
        Clean Completion Card:
        User requested: "فص صفحة بعد انهاء الجرعات تكفي رسالة تهانينا انهيت جرعاتك اليوم"
      */}
      {allCompletedToday ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs space-y-3 animate-in fade-in duration-200 transition-colors">
          <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100 dark:border-emerald-800">
            <PartyPopper className="w-7 h-7" />
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            تهانينا، أنهيت جرعاتك اليوم 🎉
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            لقد تناولت جميع أدويتك المجدولة لليوم بنجاح، وجميعها موثقة في سجل الجرعات.
          </p>
        </div>
      ) : (
        <>
          {/* Approaching Doses Countdown Spotlight Banner */}
          {approachingSlots.length > 0 && (
            <div className="relative overflow-hidden bg-surface rounded-3xl p-4 sm:p-5 ps-5 sm:ps-6 border border-line border-s-4 border-s-teal-600 shadow-[0_2px_6px_rgba(15,23,42,0.06)] space-y-3 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <Hourglass3D className="w-11 h-11 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        مؤقت العد التنازلي للجرعات المقتربة
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-600 text-white">
                        {approachingSlots.length} {approachingSlots.length === 1 ? 'جرعة قريبة' : 'جرعات قريبة'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                {approachingSlots.map(slot => (
                  <div
                    key={`spotlight-${slot.medication.id}-${slot.time}`}
                    className="bg-chip rounded-2xl p-3 border border-line flex items-center justify-between gap-3 shadow-2xs hover:shadow-xs transition-all"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-1.5 bg-surface rounded-xl shrink-0">
                        <RenderMedFormIcon form={slot.medication.form} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {slot.medication.name}
                        </h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                          الموعد: {formatDisplayTime(slot.time)}
                        </span>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <div className="timer-3d px-2.5 py-1 rounded-xl text-white font-mono font-black text-xs flex items-center gap-1">
                        <span>⏱️</span>
                        <span>{slot.timerString}</span>
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold block text-center mt-0.5 font-mono">
                        {slot.diffMinutes} دقيقة
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section Heading: "الجرعات القادمة" */}
          <div className="flex items-center justify-between pt-1">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              الجرعات القادمة
            </h2>

            {/* Filter Tabs by Period */}
            <div className="flex items-center gap-1.5 text-xs font-bold">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'morning', label: 'الصباح' },
                { id: 'afternoon', label: 'الظهر' },
                { id: 'evening', label: 'المساء' },
                { id: 'night', label: 'الليل' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedPeriod(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    selectedPeriod === tab.id
                      ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                      : 'bg-surface border-line text-chip-fg hover:bg-chip'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Medication Cards */}
          {pendingSlots.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-xs">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">لا توجد جرعات متبقية في هذه الفترة</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-5">
                يمكنك التبديل لفترة أخرى أو مراجعة قائمة أدويتك.
              </p>
              <button
                type="button"
                onClick={onGoToMedications}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                الانتقال إلى خزانة الأدوية
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {periodSections.map(section => {
                const sectionSlots = pendingSlots.filter(s => s.period === section.id);
                if (sectionSlots.length === 0 && selectedPeriod === 'all') return null;

                return (
                  <div key={section.id} className="space-y-3">
                    {selectedPeriod === 'all' && (
                      <div className="flex items-center gap-2 px-1">
                        <div className="w-2 h-2 rounded-full bg-emerald-600" />
                        <h3 className="font-bold text-slate-700 text-xs">
                          {section.title} ({sectionSlots.length} متبقية)
                        </h3>
                        <div className="flex-1 h-px bg-slate-200/80 mr-2" />
                      </div>
                    )}

                    {sectionSlots.length === 0 ? (
                      <p className="text-xs text-slate-400 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 text-center">
                        لا توجد جرعات متبقية في {section.title}.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {Array.from(
                          sectionSlots.reduce((map, slot) => {
                            const list = map.get(slot.time) || [];
                            list.push(slot);
                            map.set(slot.time, list);
                            return map;
                          }, new Map<string, typeof sectionSlots>())
                        ).map(([timeKey, groupSlots]) => (
                          <div key={`${section.id}-${timeKey}`} className="space-y-2.5">
                            {groupSlots.length >= 2 && onTakeGroup && (
                              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/60">
                                <div className="flex items-center gap-2 text-xs font-bold text-teal-900 dark:text-teal-200">
                                  <Clock3D className="w-5 h-5 shrink-0" />
                                  <span>موعد {formatDisplayTime(timeKey)} ({groupSlots.length} أدوية)</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onTakeGroup(
                                      groupSlots.map(s => ({ medicationId: s.medication.id, scheduledTime: s.time })),
                                      activeDateStr
                                    )
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-action hover:bg-action-hover text-white text-xs font-black flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  <span>تناول الكل ({groupSlots.length})</span>
                                </button>
                              </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {groupSlots.map(slot => renderCard(slot))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* "As needed" medications: no fixed times, logged when taken */}
      {asNeededMeds.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-base font-black text-slate-900 dark:text-white">أدوية عند الحاجة</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {asNeededMeds.map(med => {
              const takenToday = doseLogs.filter(
                l => l.medicationId === med.id && l.scheduledDate === activeDateStr && l.status === 'taken'
              ).length;
              return (
                <div key={med.id} className="bg-surface rounded-3xl p-4 ps-5 border border-line border-s-4 border-s-line shadow-[0_2px_6px_rgba(15,23,42,0.06)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-black text-slate-900 dark:text-white truncate">{med.name}</p>
                    <p className="text-xs text-muted">
                      {med.doseCount} × {med.strengthAmount} {med.strengthUnit}
                      {takenToday > 0 && <span> · {`أُخذت اليوم: ${takenToday}`}</span>}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTakeDose(med.id, currentTimeStr)}
                    className="px-4 py-2.5 bg-action hover:bg-action-hover text-white rounded-2xl font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>أخذت جرعة الآن</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>

      {/* Floating Quick-Add Medication Button (FAB) */}
      {onAddMedication && (
        <button
          type="button"
          onClick={onAddMedication}
          className="fixed bottom-24 end-4 z-30 w-13 h-13 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white shadow-xl shadow-teal-600/30 flex items-center justify-center active:scale-95 transition-all cursor-pointer border-2 border-white/20"
          title="إضافة دواء جديد"
          aria-label="إضافة دواء جديد"
        >
          <Plus className="w-6 h-6 stroke-[2.75]" />
        </button>
      )}

      {/* Skip Dose Modal */}
      {skipModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4">
            <h4 className="font-bold text-slate-800 text-base">
              تخطي جرعة {skipModalItem.medName}
            </h4>
            <p className="text-xs text-slate-500">
              يرجى تحديد سبب تخطي الجرعة لتوثيقها في سجلك الطبي:
            </p>

            <div className="space-y-2">
              {[
                'أمر الطبيب / استشارة صيدلي',
                'صائم',
                'شعور بالغثيان / أعراض جانبية',
                'الدواء غير متوفر حالياً',
                'نسيان أو خارج المنزل',
                'سبب آخر',
              ].map(reason => (
                <button
                  type="button"
                  key={reason}
                  onClick={() => setSkipReason(reason)}
                  className={`w-full text-right px-3.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    skipReason === reason
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSkipModalItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmSkip}
                className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                تأكيد التخطي
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smart Low-Stock Modal for Reorder / Refill */}
      <SmartLowStockModal
        isOpen={!!selectedLowStockMed}
        onClose={() => setSelectedLowStockMed(null)}
        medication={selectedLowStockMed}
        remainingDoses={
          selectedLowStockMed
            ? Math.floor(selectedLowStockMed.stock / (selectedLowStockMed.doseCount || 1))
            : 0
        }
        onRefill={(medId, amount) => {
          if (onRefillStock) {
            onRefillStock(medId, amount);
          }
        }}
      />
    </div>
  );
};
