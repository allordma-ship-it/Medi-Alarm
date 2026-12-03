import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { CheckCircle2, AlertTriangle, BellRing } from 'lucide-react';
import { DoseAlarm, type AlarmStatus } from '../plugins/doseAlarm';

/**
 * Android only: what could stop the alarms from ringing on time, each with a
 * button to the right system page. Re-checked whenever the app comes back.
 */
export const AlarmReliabilityCard: React.FC = () => {
  const [status, setStatus] = useState<AlarmStatus | null>(null);
  const [testScheduled, setTestScheduled] = useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const check = () => DoseAlarm.getStatus().then(setStatus).catch(() => {});
    check();
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  if (!status) return null;

  const handleTestLockScreenAlarm = () => {
    DoseAlarm.scheduleTestAlarm({
      delaySeconds: 5,
      title: 'تجربة منبه الدواء',
      body: 'اختبار إضاءة الشاشة المغلقة والصوت',
    })
      .then(() => {
        setTestScheduled(true);
        setTimeout(() => setTestScheduled(false), 6000);
      })
      .catch(() => {});
  };

  const items: Array<{ ok: boolean; critical: boolean; title: string; fix: string; open: () => Promise<void> }> = [
    {
      ok: status.notifications,
      critical: true,
      title: 'الإشعارات',
      fix: 'الإشعارات مغلقة: لن يظهر التنبيه.',
      open: () => DoseAlarm.openNotificationSettings(),
    },
    {
      ok: status.exactAlarms,
      critical: true,
      title: 'المنبهات الدقيقة',
      fix: 'غير مسموحة: قد يتأخر التنبيه عدة دقائق. فعّل "المنبهات والتذكيرات".',
      open: () => DoseAlarm.openExactAlarmSettings(),
    },
    {
      ok: status.batteryUnrestricted,
      critical: false,
      title: 'توفير البطارية',
      fix:
        status.manufacturer.toLowerCase() === 'samsung'
          ? 'مفعّل للتطبيق. في Samsung: الإعدادات ← البطارية ← حدود استخدام الخلفية ← أضف التطبيق إلى "التطبيقات غير الخاملة أبداً".'
          : 'مفعّل للتطبيق: قد يؤخر النظام التنبيهات. اختر "غير مقيّد" للتطبيق.',
      open: () => DoseAlarm.openBatterySettings(),
    },
    {
      ok: status.fullScreen,
      critical: false,
      title: 'شاشة التنبيه الكاملة',
      fix: 'غير مسموحة: يعمل المنبه، لكن السماح بها يحسّن ظهوره فوق شاشة القفل.',
      open: () => DoseAlarm.openFullScreenSettings(),
    },
  ];
  const problems = items.filter(i => !i.ok);

  return (
    <div className="p-3.5 rounded-2xl border border-line bg-chip text-xs space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-slate-900 dark:text-white">موثوقية التنبيهات على هذا الهاتف</p>
        <button
          type="button"
          onClick={handleTestLockScreenAlarm}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shrink-0 cursor-pointer transition-colors"
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>تجربة المنبه (5 ثوانٍ)</span>
        </button>
      </div>
      {testScheduled && (
        <p className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 font-bold border border-teal-200 dark:border-teal-800">
          ⏰ تم جدولة منبه تجريبي بعد 5 ثوانٍ — أقفل شاشة الهاتف الآن لتجربة إضاءتها تلقائياً!
        </p>
      )}
      {problems.length === 0 && (
        <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
          <CheckCircle2 className="w-4 h-4" />
          <span>كل شيء جاهز: التنبيهات ستعمل في وقتها حتى والتطبيق مغلق.</span>
        </p>
      )}
      {status.scheduleMode === 'inexact' && (
        <p className="font-bold text-red-600">التنبيهات الحالية مجدولة بشكل غير دقيق وقد تتأخر.</p>
      )}
      {problems.map(p => (
        <div key={p.title} className="flex items-start justify-between gap-2">
          <p className={`flex items-start gap-1.5 ${p.critical ? 'text-red-600' : 'text-amber-700 dark:text-amber-300'}`}>
            <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${p.critical ? 'text-red-600' : 'text-amber-700'}`} />
            <span>
              <b>{p.title}:</b> {p.fix}
            </span>
          </p>
          <button
            type="button"
            onClick={() => p.open().catch(() => {})}
            className="px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold shrink-0 cursor-pointer"
          >
            إصلاح
          </button>
        </div>
      ))}
    </div>
  );
};
