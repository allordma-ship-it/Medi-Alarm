import React, { useState, useEffect } from 'react';
import {
  Repeat,
  Save,
  CheckCircle2,
  Play,
  Sun,
  Moon,
  Laptop,
  X,
  ArrowRight,
  Languages,
  ChevronDown,
  Type,
  Sparkles,
  HardDrive,
} from 'lucide-react';
import type {
  Medication,
  DoseLog,
  UserProfile,
  RingtoneOption,
  AlertMethodOption,
  ThemeOption,
  FontSizeOption,
  VitalReading,
} from '../types/medication';
import { soundService } from '../services/sound';
import { applyTheme, applyFontSize } from '../services/theme';
import { AppIcon } from './AppIcon';
import { BackupCard } from './BackupCard';
import { AlarmReliabilityCard } from './AlarmReliabilityCard';
import { getDeviceGeminiKey, setDeviceGeminiKey } from '../services/geminiSafety';
import { getLanguage, setLanguage, type AppLanguage } from '../i18n';
import { Capacitor } from '@capacitor/core';
import { Bell3D, Cloud3D, Speaker3D } from './Icon3D';

const currentLanguage = getLanguage();

interface AccountProfileViewProps {
  userProfile: UserProfile;
  medications: Medication[];
  doseLogs: DoseLog[];
  vitals?: VitalReading[];
  onRestoreData: (medications: Medication[], doseLogs: DoseLog[], userProfile?: UserProfile, vitals?: VitalReading[]) => void;
  onSaveProfile: (profile: UserProfile) => void;
  onOpenDriveModal: () => void;
  isDriveConnected: boolean;
  onOpenImagePreview?: (url?: string) => void;
  onExit?: () => void;
}

const RINGTONES: Array<{ id: RingtoneOption; name: string }> = [
  { id: 'gentle', name: 'نغمة هادئة' },
  { id: 'chime', name: 'نغمة المستشفى' },
  { id: 'bell', name: 'جرس الكريستال' },
  { id: 'pulse', name: 'نغمة إيقاعية' },
];

const METHOD_HINTS: Record<AlertMethodOption, string> = {
  visual_sound: 'شاشة تنبيه كاملة مع الصوت والاهتزاز',
  sound_vibration: 'بطاقة صغيرة أعلى الشاشة مع الصوت والاهتزاز',
  sound: 'بطاقة صغيرة مع الصوت، بدون اهتزاز',
  notifications: 'إشعار النظام فقط، بدون تنبيه داخل التطبيق',
};

const ALERT_METHODS: Array<{ id: AlertMethodOption; title: string; icon: string }> = [
  { id: 'visual_sound', title: 'صوت وشاشة كاملة', icon: '🔔' },
  { id: 'sound_vibration', title: 'صوت واهتزاز', icon: '📳' },
  { id: 'sound', title: 'صوت فقط', icon: '🔊' },
  { id: 'notifications', title: 'إشعارات النظام', icon: '📱' },
];

const FONT_SIZE_OPTIONS: Array<{ id: FontSizeOption; title: string; sampleClass: string }> = [
  { id: 'normal', title: 'عادي', sampleClass: 'text-sm' },
  { id: 'large', title: 'كبير', sampleClass: 'text-base' },
  { id: 'xlarge', title: 'كبير جداً', sampleClass: 'text-lg' },
];

type SettingsSectionId = 'appearance' | 'alarms' | 'backup' | 'ai';

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({
  userProfile,
  medications,
  doseLogs,
  vitals = [],
  onRestoreData,
  onSaveProfile,
  onOpenDriveModal,
  isDriveConnected,
  onExit,
}) => {
  // Form values - opens directly in edit mode
  const [name, setName] = useState(userProfile.name || '');
  const [theme, setTheme] = useState<ThemeOption>(userProfile.theme || 'light');
  const [fontSize, setFontSize] = useState<FontSizeOption>(userProfile.fontSize || 'normal');
  const [ringtone, setRingtone] = useState<RingtoneOption>(userProfile.ringtone || 'gentle');
  const [alertMethod, setAlertMethod] = useState<AlertMethodOption>(userProfile.alertMethod || 'visual_sound');
  const [repeatCount, setRepeatCount] = useState<number>(userProfile.repeatCount ?? 3);
  const [reminderIntervalMinutes, setReminderIntervalMinutes] = useState<number>(userProfile.reminderIntervalMinutes ?? 10);
  const [ringDurationSeconds, setRingDurationSeconds] = useState<number>(userProfile.ringDurationSeconds ?? 15);
  const [alarmVolume, setAlarmVolume] = useState<number>(userProfile.alarmVolume ?? -1);
  const [defaultSnoozeMinutes, setDefaultSnoozeMinutes] = useState<number>(userProfile.defaultSnoozeMinutes ?? 10);

  const [openSections, setOpenSections] = useState<Record<SettingsSectionId, boolean>>({
    appearance: true,
    alarms: true,
    backup: false,
    ai: false,
  });

  const toggleSection = (id: SettingsSectionId) => {
    setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');
  useEffect(() => {
    getDeviceGeminiKey().then(setGeminiKey).catch(() => {});
  }, []);
  const [geminiKeySaved, setGeminiKeySaved] = useState(false);

  const handleTestRingtone = (toneId: RingtoneOption) => {
    const saved = soundService.volume;
    soundService.volume = alarmVolume < 0 ? 1 : alarmVolume / 100;
    soundService.playRingtone(toneId);
    soundService.volume = saved;
  };

  // Cancel edit and exit
  const handleCancelAndExit = () => {
    setName(userProfile.name || '');
    setTheme(userProfile.theme || 'light');
    setFontSize(userProfile.fontSize || 'normal');
    setRingtone(userProfile.ringtone || 'gentle');
    setAlertMethod(userProfile.alertMethod || 'visual_sound');
    setRepeatCount(userProfile.repeatCount ?? 3);
    setReminderIntervalMinutes(userProfile.reminderIntervalMinutes ?? 10);
    setRingDurationSeconds(userProfile.ringDurationSeconds ?? 15);
    setAlarmVolume(userProfile.alarmVolume ?? -1);
    setDefaultSnoozeMinutes(userProfile.defaultSnoozeMinutes ?? 10);
    applyTheme(userProfile.theme || 'light');
    applyFontSize(userProfile.fontSize || 'normal');
    if (onExit) {
      onExit();
    }
  };

  // Save changes
  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated: UserProfile = {
      name: name.trim(),
      avatarUrl: '',
      theme,
      fontSize,
      ringtone,
      alertMethod,
      repeatCount: Number(repeatCount),
      reminderIntervalMinutes: Number(reminderIntervalMinutes),
      ringDurationSeconds: Number(ringDurationSeconds),
      alarmVolume: Number(alarmVolume),
      defaultSnoozeMinutes: Number(defaultSnoozeMinutes),
      updatedAt: new Date().toISOString(),
    };

    applyTheme(theme);
    applyFontSize(fontSize);
    onSaveProfile(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      if (onExit) {
        onExit();
      }
    }, 1200);
  };

  const themeLabel = theme === 'dark' ? 'ليلي' : theme === 'system' ? 'تلقائي' : 'نهاري';
  const fontLabel = fontSize === 'xlarge' ? 'كبير جداً' : fontSize === 'large' ? 'كبير' : 'عادي';
  const ringtoneLabel = RINGTONES.find(r => r.id === ringtone)?.name || 'نغمة هادئة';

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-safe-content animate-in fade-in duration-200">
      {/* Sticky Success Alert Toast when saved */}
      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-teal-600 text-white shadow-xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-white" />
            <span className="font-bold text-sm">تم حفظ التعديلات بنجاح!</span>
          </div>
          <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-lg">تم الحفظ</span>
        </div>
      )}

      {/* Page Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <AppIcon size="md" />
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              إعدادات الحساب
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تخصيص المظهر، المنبهات، والنسخ الاحتياطي بسهولة
            </p>
          </div>
        </div>

        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            title="خروج من حسابي"
          >
            <span>رجوع</span>
            <ArrowRight className="w-4 h-4 rotate-180 ltr:rotate-0" />
          </button>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* SECTION 1: Appearance, Name, Language & Accessibility Font Size */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <button
            type="button"
            onClick={() => toggleSection('appearance')}
            className="w-full p-5 sm:px-7 flex items-center justify-between gap-3 text-right cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            aria-expanded={openSections.appearance}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 shrink-0">
                <Sun className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  المظهر واللغة وحجم الخط
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {themeLabel} · خط {fontLabel} · {currentLanguage === 'en' ? 'English' : 'العربية'}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
                openSections.appearance ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.appearance && (
            <div className="px-5 pb-6 sm:px-7 space-y-6 border-t border-slate-100 dark:border-slate-800 pt-5">
              {/* Optional Name for Greeting */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  الاسم الشخصي (اختياري للترحيب)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="مثال: أحمد"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Language */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Languages className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>اللغة</span>
                </label>
                <div className="grid grid-cols-2 gap-3" data-no-translate>
                  {([
                    { id: 'ar' as AppLanguage, title: 'العربية' },
                    { id: 'en' as AppLanguage, title: 'English' },
                  ]).map(l => {
                    const isSelected = currentLanguage === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => !isSelected && setLanguage(l.id)}
                        className={`p-3.5 rounded-2xl border text-sm font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 ring-2 ring-teal-500/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-800 dark:text-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {l.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  مظهر التطبيق
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'light' as ThemeOption, title: 'وضع نهاري', icon: Sun },
                    { id: 'dark' as ThemeOption, title: 'وضع ليلي', icon: Moon },
                    { id: 'system' as ThemeOption, title: 'وضع النظام', icon: Laptop },
                  ].map(t => {
                    const isSelected = theme === t.id;
                    const Icon = t.icon;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => {
                          setTheme(t.id);
                          applyTheme(t.id);
                        }}
                        className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between cursor-pointer hover:border-emerald-400 ${
                          isSelected
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-xs ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                        }`}
                      >
                        <span className={`text-xs sm:text-sm font-bold ${isSelected ? 'text-emerald-950 dark:text-emerald-300' : 'text-slate-800 dark:text-slate-200'}`}>
                          {t.title}
                        </span>
                        <div className="p-2 bg-white dark:bg-slate-800 rounded-xl shadow-xs border border-slate-100 dark:border-slate-700">
                          <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Size for Accessibility / Seniors */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>حجم الخط (مريح للقراءة وكبار السن)</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {FONT_SIZE_OPTIONS.map(opt => {
                    const isSelected = fontSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setFontSize(opt.id);
                          applyFontSize(opt.id);
                        }}
                        className={`p-3 rounded-2xl border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          isSelected
                            ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-300 ring-2 ring-teal-500/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                        }`}
                      >
                        <span className={`font-black ${opt.sampleClass}`}>أ ب</span>
                        <span className="text-xs font-bold">{opt.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 2: Alarms, Ringtone, Snooze & Reliability */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <button
            type="button"
            onClick={() => toggleSection('alarms')}
            className="w-full p-5 sm:px-7 flex items-center justify-between gap-3 text-right cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            aria-expanded={openSections.alarms}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Bell3D className="w-8 h-8 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  المنبهات والصوت وموثوقية التذكير
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {ringtoneLabel} · غفوة {defaultSnoozeMinutes} د · رنين {ringDurationSeconds} ث
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
                openSections.alarms ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.alarms && (
            <div className="px-5 pb-6 sm:px-7 space-y-6 border-t border-slate-100 dark:border-slate-800 pt-5">
              {/* Ringtone */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Speaker3D className="w-6 h-6" />
                  <span>نغمة التنبيه</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {RINGTONES.map(tone => {
                    const isSelected = ringtone === tone.id;
                    return (
                      <div
                        key={tone.id}
                        onClick={() => setRingtone(tone.id)}
                        className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-400 ${
                          isSelected
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-xs ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              isSelected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                          </div>
                          <span className={`text-xs sm:text-sm font-bold ${isSelected ? 'text-emerald-950 dark:text-emerald-300' : 'text-slate-800 dark:text-slate-200'}`}>
                            {tone.name}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTestRingtone(tone.id);
                          }}
                          className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 shadow-xs transition-all cursor-pointer shrink-0"
                          title="استماع للنغمة"
                        >
                          <Play className="w-4 h-4 fill-emerald-600 dark:fill-emerald-400" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Alert Method */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">طريقة التنبيه</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ALERT_METHODS.map(method => {
                    const isSelected = alertMethod === method.id;
                    return (
                      <div
                        key={method.id}
                        onClick={() => setAlertMethod(method.id)}
                        className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer hover:border-emerald-400 ${
                          isSelected
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-xs ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                        }`}
                      >
                        <span className="text-xl p-2 bg-white dark:bg-slate-800 rounded-xl shadow-xs border border-slate-100 dark:border-slate-700">
                          {method.icon}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className={`block text-xs sm:text-sm font-bold ${isSelected ? 'text-emerald-950 dark:text-emerald-300' : 'text-slate-800 dark:text-slate-200'}`}>
                            {method.title}
                          </span>
                          <span className="block text-[11px] text-muted mt-0.5">{METHOD_HINTS[method.id]}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <AlarmReliabilityCard />
              </div>

              {/* Repetition, Duration, Volume & Default Snooze */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Repeat className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>التكرار والغفوة ومستوى الصوت</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      تكرار التنبيه
                    </label>
                    <select
                      value={repeatCount}
                      onChange={e => setRepeatCount(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value={1}>مرة واحدة</option>
                      <option value={2}>مرتان</option>
                      <option value={3}>3 مرات</option>
                      <option value={5}>5 مرات</option>
                      <option value={0}>مستمر حتى التأكيد</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      الفاصل الزمني للتكرار
                    </label>
                    <select
                      value={reminderIntervalMinutes}
                      onChange={e => setReminderIntervalMinutes(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value={5}>كل 5 دقائق</option>
                      <option value={10}>كل 10 دقائق</option>
                      <option value={15}>كل 15 دقيقة</option>
                      <option value={30}>كل 30 دقيقة</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      مدة الغفوة الافتراضية (Snooze)
                    </label>
                    <select
                      value={defaultSnoozeMinutes}
                      onChange={e => setDefaultSnoozeMinutes(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value={5}>5 دقائق</option>
                      <option value={10}>10 دقائق</option>
                      <option value={15}>15 دقيقة</option>
                      <option value={30}>30 دقيقة</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      مدة الرنين
                    </label>
                    <select
                      value={ringDurationSeconds}
                      onChange={e => setRingDurationSeconds(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value={5}>5 ثوانٍ</option>
                      <option value={10}>10 ثوانٍ</option>
                      <option value={15}>15 ثانية</option>
                      <option value={30}>30 ثانية</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      مستوى صوت التنبيه
                    </label>
                    <select
                      value={alarmVolume}
                      onChange={e => setAlarmVolume(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value={-1}>حسب صوت المنبه في الهاتف</option>
                      <option value={25}>منخفض (25%)</option>
                      <option value={50}>متوسط (50%)</option>
                      <option value={75}>مرتفع (75%)</option>
                      <option value={100}>أعلى صوت (100%)</option>
                    </select>
                    <p className="text-[11px] text-muted mt-1">
                      نسبة من صوت المنبه في الهاتف، لتنبيه التطبيق فقط — لا يغيّر التطبيق صوت الهاتف.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 3: Backup & Sync */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <button
            type="button"
            onClick={() => toggleSection('backup')}
            className="w-full p-5 sm:px-7 flex items-center justify-between gap-3 text-right cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            aria-expanded={openSections.backup}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  النسخ الاحتياطي والمزامنة
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {medications.length} أدوية · {doseLogs.length} سجل · تشفير AES-256
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
                openSections.backup ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.backup && (
            <div className="px-5 pb-6 sm:px-7 space-y-4 border-t border-slate-100 dark:border-slate-800 pt-5">
              <BackupCard medications={medications} doseLogs={doseLogs} userProfile={userProfile} vitals={vitals} onRestore={onRestoreData} />

              {!Capacitor.isNativePlatform() && (
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-center sm:text-right">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center sm:justify-start gap-2">
                      <Cloud3D className="w-6 h-6" />
                      <span>النسخ الاحتياطي عبر Google Drive</span>
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenDriveModal}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer shrink-0"
                  >
                    {isDriveConnected ? 'إدارة النسخ الاحتياطي' : 'ربط Google Drive'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION 4: Gemini AI Key (Android only) */}
        {Capacitor.isNativePlatform() && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            <button
              type="button"
              onClick={() => toggleSection('ai')}
              className="w-full p-5 sm:px-7 flex items-center justify-between gap-3 text-right cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              aria-expanded={openSections.ai}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    الفحص الذكي (Gemini AI)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {geminiKey ? 'المفتاح محفوظ مشفّراً على الهاتف' : 'اختياري · لتحليل التفاعلات بالذكاء الاصطناعي'}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
                  openSections.ai ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openSections.ai && (
              <div className="px-5 pb-6 sm:px-7 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
                <p className="text-xs text-muted leading-relaxed">
                  لتفعيل التحليل الذكي في التطبيق أدخل مفتاح Gemini API الخاص بك (مجاني من aistudio.google.com/apikey). يُحفظ مشفّراً على هذا الهاتف فقط (Android Keystore) ولا يدخل في النسخ الاحتياطي.
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={geminiKey}
                    onChange={e => {
                      setGeminiKey(e.target.value);
                      setGeminiKeySaved(false);
                    }}
                    onKeyDown={e => e.key === 'Enter' && e.preventDefault()}
                    autoComplete="off"
                    placeholder="AIza…"
                    className="flex-1 min-w-0 px-3 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setDeviceGeminiKey(geminiKey)
                        .then(() => setGeminiKeySaved(true))
                        .catch(() => setGeminiKeySaved(false));
                    }}
                    className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
                  >
                    حفظ المفتاح
                  </button>
                </div>
                {geminiKeySaved && <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">تم حفظ المفتاح.</p>}
              </div>
            )}
          </div>
        )}

        {/* Bottom Actions: حفظ التعديل او الغاء وخروج من حسابي */}
        <div className="sticky bottom-16 sm:bottom-4 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl flex items-center justify-between gap-3 mt-6">
          <button
            type="button"
            onClick={handleCancelAndExit}
            className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm rounded-2xl transition-all cursor-pointer flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700"
          >
            <X className="w-4 h-4" />
            <span>إلغاء وخروج من حسابي</span>
          </button>

          <button
            type="submit"
            className="flex-1 py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-teal-600/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>حفظ التعديل</span>
          </button>
        </div>
      </form>
    </div>
  );
};
