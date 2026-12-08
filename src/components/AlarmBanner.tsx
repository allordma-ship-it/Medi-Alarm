import React, { useState } from 'react';
import { Bell, Check, Clock, Volume2, VolumeX, X } from 'lucide-react';
import type { Medication, RingtoneOption } from '../types/medication';
import { useAlarmRinging } from '../hooks/useAlarmRinging';

interface AlarmBannerProps {
  isOpen: boolean;
  medication: Medication | null;
  scheduledTime: string;
  ringtone: RingtoneOption;
  ringSeconds: number;
  vibrate: boolean;
  ringKey: string;
  defaultSnoozeMinutes?: number;
  onTake: (medId: string, time: string) => void;
  onSnooze: (medId: string, time: string, minutes?: number) => void;
  onMute: () => void;
}

/**
 * Compact alarm for the "sound only" and "sound + vibration" methods:
 * a card at the top of the screen instead of the full-screen alarm.
 */
export const AlarmBanner: React.FC<AlarmBannerProps> = ({
  isOpen,
  medication,
  scheduledTime,
  ringtone,
  ringSeconds,
  vibrate,
  ringKey,
  defaultSnoozeMinutes = 10,
  onTake,
  onSnooze,
  onMute,
}) => {
  const [mutedForKey, setMutedForKey] = useState<string | null>(null);
  const isMuted = isOpen && mutedForKey === ringKey;

  useAlarmRinging(isOpen && !!medication, ringtone, ringSeconds, vibrate, isMuted, ringKey);

  if (!isOpen || !medication) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pointer-events-none">
      <div
        role="alertdialog"
        aria-label="تنبيه جرعة الدواء الآن"
        className="pointer-events-auto max-w-md mx-auto bg-surface border border-line border-s-4 border-s-teal-600 rounded-3xl shadow-xl p-4 space-y-3 animate-in fade-in slide-in-from-top-4 duration-300"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted">تنبيه جرعة الدواء الآن</p>
              <p className="font-black text-slate-900 dark:text-white truncate">{medication.name}</p>
              <p className="text-xs text-chip-fg flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{scheduledTime}</span>
                <span>·</span>
                <span>
                  {medication.doseCount} × {medication.strengthAmount} {medication.strengthUnit}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMutedForKey(k => (k === ringKey ? null : ringKey))}
              title={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              className="p-2 rounded-xl bg-chip text-chip-fg cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onMute}
              title="إغلاق شاشة التنبيه حالياً"
              className="p-2 rounded-xl bg-chip text-chip-fg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onTake(medication.id, scheduledTime)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-action hover:bg-action-hover text-white rounded-2xl font-bold text-sm cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>أخذت الدواء</span>
          </button>
          <button
            type="button"
            onClick={() => onSnooze(medication.id, scheduledTime, defaultSnoozeMinutes)}
            className="px-4 py-2.5 border border-slate-300 dark:border-line text-muted hover:bg-chip rounded-2xl font-bold text-sm cursor-pointer"
          >
            تأجيل {defaultSnoozeMinutes} {defaultSnoozeMinutes <= 10 ? 'دقائق' : 'دقيقة'}
          </button>
        </div>
      </div>
    </div>
  );
};
