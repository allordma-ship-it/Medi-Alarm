import React, { useEffect, useState } from 'react';
import { Bell, Check, Clock, VolumeX, Volume2 } from 'lucide-react';
import type { Medication, RingtoneOption } from '../types/medication';
import { soundService } from '../services/sound';
import { AppIcon } from './AppIcon';

interface FullScreenAlarmModalProps {
  isOpen: boolean;
  medication: Medication | null;
  scheduledTime: string;
  ringtone: RingtoneOption;
  onTake: (medId: string, time: string) => void;
  onSnooze: (medId: string, time: string, minutes?: number) => void;
  onMute: () => void;
}

const SNOOZE_PRESETS = [
  { minutes: 5, label: '5 دقائق' },
  { minutes: 10, label: '10 دقائق' },
  { minutes: 15, label: '15 دقيقة' },
  { minutes: 30, label: '30 دقيقة' },
];

export const FullScreenAlarmModal: React.FC<FullScreenAlarmModalProps> = ({
  isOpen,
  medication,
  scheduledTime,
  ringtone,
  onTake,
  onSnooze,
  onMute,
}) => {
  const [selectedSnoozeMinutes, setSelectedSnoozeMinutes] = useState<number>(10);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!isOpen || !medication) {
      setIsMuted(false);
      return;
    }

    // Muted: no sound and no vibration until un-muted
    if (isMuted) return;

    // Trigger Android haptic vibration if supported
    if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
      try {
        navigator.vibrate([400, 250, 400, 250, 800]);
      } catch {
        // Ignore if vibration fails or not allowed
      }
    }

    // Play ringing sound
    soundService.playRingtone(ringtone);
    const interval = setInterval(() => {
      soundService.playRingtone(ringtone);
    }, 4500);

    return () => {
      clearInterval(interval);
      if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
        try {
          navigator.vibrate(0);
        } catch {
          // Ignore
        }
      }
    };
  }, [isOpen, medication, ringtone, isMuted]);

  if (!isOpen || !medication) return null;

  const handleMuteToggle = () => {
    setIsMuted(prev => !prev);
  };

  const getFormLabel = (form: string) => {
    switch (form) {
      case 'tablet': return 'أقراص / حبوب';
      case 'capsule': return 'كبسولات';
      case 'syrup': return 'شراب';
      case 'drops': return 'قطرات';
      case 'injection': return 'حقنة';
      case 'inhaler': return 'بخاخ';
      case 'cream': return 'مرهم';
      default: return 'دواء';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-slate-950 via-[#101D38] to-[#0F1419] text-white flex flex-col justify-between pt-[max(1.25rem,env(safe-area-inset-top,0px))] pb-[max(2.25rem,env(safe-area-inset-bottom,0px))] px-5 sm:px-10 overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
      
      {/* Top Header Bar: Status Badge and Sound Control */}
      <div className="flex items-center justify-between w-full max-w-lg mx-auto shrink-0 pt-2">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#64B5F6]/20 text-[#64B5F6] border border-[#64B5F6]/40 text-xs sm:text-sm font-bold shadow-lg shadow-[#1E88E5]/40">
          <Bell className="w-4 h-4 animate-bounce text-[#64B5F6]" />
          <span>تنبيه جرعة الدواء الآن</span>
        </div>

        <button
          type="button"
          onClick={handleMuteToggle}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
            isMuted 
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' 
              : 'bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white border-white/15'
          }`}
          title={isMuted ? 'إلغاء كتم الصوت' : 'كتم رنين التنبيه'}
        >
          {isMuted ? (
            <>
              <VolumeX className="w-4 h-4 text-amber-300" />
              <span>مكتوم</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-[#64B5F6]" />
              <span>كتم الصوت</span>
            </>
          )}
        </button>
      </div>

      {/* Main Alert Body: App Icon + Medication Details */}
      <div className="flex flex-col items-center text-center my-auto py-6 sm:py-8 space-y-5 max-w-lg mx-auto w-full">
        {/* Pulsing App Icon Halo */}
        <div className="relative my-2">
          {/* Animated pulsing outer waves */}
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-[#64B5F6]/20 animate-ping absolute inset-0 -z-10" />
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl bg-[#64B5F6]/10 animate-pulse absolute -inset-2 -z-10 blur-sm" />
          
          {/* App Official Icon as the main alert centerpiece */}
          <div className="ring-4 ring-[#64B5F6]/50 rounded-3xl shadow-2xl shadow-[#1E88E5]/60 p-1.5 bg-[#1E88E5]/30 backdrop-blur-md">
            <AppIcon size="xl" className="sm:w-28 sm:h-28" />
          </div>
        </div>

        {/* Medication Name & Time */}
        <div className="space-y-1.5 w-full">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#1E88E5]/80 border border-[#64B5F6]/40 text-[#64B5F6] font-mono text-sm sm:text-base font-bold shadow-sm">
            <Clock className="w-4 h-4 text-[#64B5F6]" />
            <span>موعد الجرعة: {scheduledTime}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight mt-2">
            {medication.name}
          </h2>

          {medication.genericName && (
            <p className="text-sm sm:text-base text-teal-100/90 font-sans">
              {medication.genericName}
            </p>
          )}
        </div>

        {/* Clean Dosage Only (No food instructions, No remaining stock, No notes) */}
        <div className="flex items-center justify-center text-xs sm:text-sm w-full">
          <span className="px-4 py-2 bg-white/10 rounded-2xl font-bold backdrop-blur-md border border-white/15 text-slate-100">
            الجرعة: {medication.doseCount} {getFormLabel(medication.form)}
            {medication.strengthAmount ? ` (${medication.strengthAmount} ${medication.strengthUnit})` : ''}
          </span>
        </div>
      </div>

      {/* Bottom Action Section: Designed with Android Safe Area in Mind */}
      <div className="w-full max-w-md mx-auto space-y-3 shrink-0 pt-2">
        {/* 1. Primary Action: أخذت الدواء */}
        <button
          type="button"
          onClick={() => onTake(medication.id, scheduledTime)}
          className="w-full py-4 sm:py-4.5 px-6 bg-[#64B5F6] hover:bg-[#42A5F5] active:scale-[0.98] text-[#0A2E66] font-black text-lg rounded-2xl shadow-2xl shadow-[#64B5F6]/40 transition-all cursor-pointer flex items-center justify-center gap-2.5"
        >
          <Check className="w-6 h-6 stroke-[3.5] text-[#0A2E66]" />
          <span>أخذت الدواء</span>
        </button>

        {/* 2. Secondary Action: تأجيل التنبيه with minute presets */}
        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-300 px-1 font-semibold">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>مدة تأجيل التنبيه:</span>
            </span>
            <span className="text-amber-300 font-bold">{selectedSnoozeMinutes} دقيقة</span>
          </div>

          {/* Quick Snooze Preset Chips */}
          <div className="grid grid-cols-4 gap-1.5">
            {SNOOZE_PRESETS.map(preset => (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => setSelectedSnoozeMinutes(preset.minutes)}
                className={`py-1.5 px-1 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                  selectedSnoozeMinutes === preset.minutes
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'bg-white/10 hover:bg-white/15 text-slate-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Trigger Snooze Button */}
          <button
            type="button"
            onClick={() => onSnooze(medication.id, scheduledTime, selectedSnoozeMinutes)}
            className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 active:scale-[0.98] text-white font-black text-sm rounded-xl border border-white/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>تأجيل التنبيه ({selectedSnoozeMinutes} دقائق)</span>
          </button>
        </div>

        {/* Close/Mute secondary helper */}
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onMute}
            className="text-xs text-slate-400 hover:text-slate-200 py-1 px-3 rounded-lg transition-colors cursor-pointer"
          >
            إغلاق شاشة التنبيه حالياً
          </button>
        </div>
      </div>
    </div>
  );
};
