import React, { useState, useEffect } from 'react';
import { 
  User, 
  Volume2, 
  Bell, 
  Repeat, 
  Save, 
  CheckCircle2, 
  Play, 
  Cloud, 
  Sun, 
  Moon, 
  Laptop,
  X,
  ArrowRight,
  Languages,
} from 'lucide-react';
import type { Medication, DoseLog, UserProfile, RingtoneOption, AlertMethodOption, ThemeOption } from '../types/medication';
import { soundService } from '../services/sound';
import { applyTheme } from '../services/theme';
import { AppIcon } from './AppIcon';
import { BackupCard } from './BackupCard';
import { getDeviceGeminiKey, setDeviceGeminiKey } from '../services/geminiSafety';
import { getLanguage, setLanguage, type AppLanguage } from '../i18n';
import { Capacitor } from '@capacitor/core';
import { DoseAlarm } from '../plugins/doseAlarm';

const currentLanguage = getLanguage();

interface AccountProfileViewProps {
  userProfile: UserProfile;
  medications: Medication[];
  doseLogs: DoseLog[];
  onRestoreData: (medications: Medication[], doseLogs: DoseLog[]) => void;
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

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({
  userProfile,
  medications,
  doseLogs,
  onRestoreData,
  onSaveProfile,
  onOpenDriveModal,
  isDriveConnected,
  onExit,
}) => {
  // Form values - opens directly in edit mode as requested
  const [name, setName] = useState(userProfile.name || '');
  const [theme, setTheme] = useState<ThemeOption>(userProfile.theme || 'light');
  const [ringtone, setRingtone] = useState<RingtoneOption>(userProfile.ringtone || 'gentle');
  const [alertMethod, setAlertMethod] = useState<AlertMethodOption>(userProfile.alertMethod || 'visual_sound');
  const [repeatCount, setRepeatCount] = useState<number>(userProfile.repeatCount ?? 3);
  const [reminderIntervalMinutes, setReminderIntervalMinutes] = useState<number>(userProfile.reminderIntervalMinutes ?? 10);
  const [ringDurationSeconds, setRingDurationSeconds] = useState<number>(userProfile.ringDurationSeconds ?? 15);
  const [alarmVolume, setAlarmVolume] = useState<number>(userProfile.alarmVolume ?? -1);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [geminiKey, setGeminiKey] = useState(getDeviceGeminiKey());
  const [geminiKeySaved, setGeminiKeySaved] = useState(false);

  // Android: is the alarm allowed to appear over the lock screen?
  const [lockScreenAlarmBlocked, setLockScreenAlarmBlocked] = useState(false);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const check = () =>
      DoseAlarm.getStatus()
        .then(st => setLockScreenAlarmBlocked(!st.fullScreen))
        .catch(() => {});
    check();
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const handleTestRingtone = (toneId: RingtoneOption) => {
    // Preview at the volume currently selected on this page
    const saved = soundService.volume;
    soundService.volume = alarmVolume < 0 ? 1 : alarmVolume / 100;
    soundService.playRingtone(toneId);
    soundService.volume = saved;
  };

  // Cancel edit and exit
  const handleCancelAndExit = () => {
    setName(userProfile.name || '');
    setTheme(userProfile.theme || 'light');
    setRingtone(userProfile.ringtone || 'gentle');
    setAlertMethod(userProfile.alertMethod || 'visual_sound');
    setRepeatCount(userProfile.repeatCount ?? 3);
    setReminderIntervalMinutes(userProfile.reminderIntervalMinutes ?? 10);
    setRingDurationSeconds(userProfile.ringDurationSeconds ?? 15);
    setAlarmVolume(userProfile.alarmVolume ?? -1);
    applyTheme(userProfile.theme || 'light');
    if (onExit) {
      onExit();
    }
  };

  // Save changes
  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated: UserProfile = {
      name: name.trim(), // optional: an empty name just means no name in the greeting
      avatarUrl: '', // Official app icon used
      theme,
      ringtone,
      alertMethod,
      repeatCount: Number(repeatCount),
      reminderIntervalMinutes: Number(reminderIntervalMinutes),
      ringDurationSeconds: Number(ringDurationSeconds),
      alarmVolume: Number(alarmVolume),
      updatedAt: new Date().toISOString(),
    };

    applyTheme(theme);
    onSaveProfile(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      if (onExit) {
        onExit();
      }
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-safe-content animate-in fade-in duration-200">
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
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            إعدادات الحساب
          </h2>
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

      <form onSubmit={handleSave} className="space-y-5">
        {/* Language (applies immediately) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Languages className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <span>اللغة</span>
            </h3>
          </div>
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
                  className={`p-4 rounded-2xl border text-sm font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50 text-teal-800 dark:text-teal-300 ring-2 ring-teal-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-800 dark:text-slate-200 hover:border-teal-400'
                  }`}
                >
                  {l.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Theme Settings (Dark / Light / System) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sun className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>مظهر التطبيق</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'light' as ThemeOption, title: 'وضع نهاري', icon: Sun },
              { id: 'dark' as ThemeOption, title: 'وضع ليلي', icon: Moon },
              { id: 'system' as ThemeOption, title: 'وضع النظام', icon: Laptop },
            ].map(t => {
              const isSelected = theme === t.id;
              const Icon = t.icon;

              return (
                <div
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between cursor-pointer hover:border-emerald-400 ${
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
                      {t.title}
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-xl shadow-xs border border-slate-100 dark:border-slate-700">
                    <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 3: Ringtone Selection & Preview */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>نغمة التنبيه</span>
            </h3>
          </div>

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
                    className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 dark:hover:border-emerald-700 shadow-xs transition-all cursor-pointer shrink-0"
                    title="استماع للنغمة"
                  >
                    <Play className="w-4 h-4 fill-emerald-600 dark:fill-emerald-400" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 4: Alert Method */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Bell className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>طريقة التنبيه</span>
          </h3>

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

          {lockScreenAlarmBlocked && (
            <div className="p-3.5 rounded-2xl border border-amber-700/30 bg-amber-100 text-amber-700 text-xs space-y-2">
              <p className="font-bold">شاشة التنبيه على القفل غير مسموحة</p>
              <p>اسمح للتطبيق بعرض التنبيه بملء الشاشة حتى تستطيع تسجيل الجرعة أو تأجيلها دون فتح القفل.</p>
              <button
                type="button"
                onClick={() => DoseAlarm.openFullScreenSettings()}
                className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                فتح الإعدادات
              </button>
            </div>
          )}
        </div>

        {/* Section 5: Repetition and Duration */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Repeat className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>تكرار ومدة التنبيه</span>
          </h3>

          <p className="text-xs text-muted leading-relaxed">
            إذا لم تسجّل الجرعة (أخذتها أو تخطيتها)، يعود التنبيه بعد الفاصل الزمني حتى عدد المرات المختار. كل تنبيه يرنّ للمدة المختارة.
          </p>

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
                <option value={1} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">مرة واحدة</option>
                <option value={2} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">مرتان</option>
                <option value={3} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">3 مرات</option>
                <option value={5} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">5 مرات</option>
                <option value={0} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">مستمر حتى التأكيد</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الفاصل الزمني
              </label>
              <select
                value={reminderIntervalMinutes}
                onChange={e => setReminderIntervalMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value={5} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">كل 5 دقائق</option>
                <option value={10} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">كل 10 دقائق</option>
                <option value={15} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">كل 15 دقيقة</option>
                <option value={30} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">كل 30 دقيقة</option>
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
                <option value={5} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">5 ثوانٍ</option>
                <option value={10} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">10 ثوانٍ</option>
                <option value={15} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">15 ثانية</option>
                <option value={30} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">30 ثانية</option>
              </select>
            </div>

            <div>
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
              <p className="text-[11px] text-muted mt-1">يُطبّق على صوت تنبيه التطبيق فقط، ويعود صوت الهاتف كما كان بعد انتهاء الرنين.</p>
            </div>
          </div>
        </div>

        {/* Backup to a file (works everywhere, also without a Google account) */}
        <BackupCard medications={medications} doseLogs={doseLogs} onRestore={onRestoreData} />

        {/* AI check in the Android app: the user's own Gemini key, kept on this phone only */}
        {Capacitor.isNativePlatform() && (
          <div className="bg-surface rounded-3xl p-5 sm:p-7 border border-line shadow-xs space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">الفحص الذكي (Gemini)</h3>
            <p className="text-xs text-muted leading-relaxed">
              لتفعيل التحليل الذكي في التطبيق أدخل مفتاح Gemini API الخاص بك (مجاني من aistudio.google.com/apikey). يُحفظ على هذا الهاتف فقط ولا يدخل في النسخ الاحتياطي.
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
                  setDeviceGeminiKey(geminiKey);
                  setGeminiKeySaved(true);
                }}
                className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
              >
                حفظ المفتاح
              </button>
            </div>
            {geminiKeySaved && <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">تم حفظ المفتاح.</p>}
          </div>
        )}

        {/* Section 6: Google Drive Cloud Backup (web only: Google sign-in isn't set up for the Android app) */}
        {!Capacitor.isNativePlatform() && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors">
          <div className="text-center sm:text-right">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center sm:justify-start gap-2">
              <Cloud className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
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
