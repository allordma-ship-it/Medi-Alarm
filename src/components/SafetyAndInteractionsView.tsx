import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Sparkles,
  Activity,
  Search,
  Loader2,
  ArrowRightLeft,
} from 'lucide-react';
import type { Medication } from '../types/medication';
import {
  checkInteractions,
  checkOverdose,
  checkDuplicates,
  testPairInteraction,
  getMedicationDailyDoseLimit,
  KNOWN_DRUGS_COUNT,
  INTERACTION_RULES_COUNT,
} from '../services/drugInteractions';
import { Capacitor } from '@capacitor/core';
import {
  analyzeMedicationSafetyWithAI,
  setDeviceGeminiKey,
  type AISafetyReport,
} from '../services/geminiSafety';
import { Capsule3D, Shield3D, Warning3D } from './Icon3D';

interface SafetyAndInteractionsViewProps {
  medications: Medication[];
}

export const SafetyAndInteractionsView: React.FC<SafetyAndInteractionsViewProps> = ({
  medications,
}) => {
  // Test pair sandbox states (empty by default so the user enters their own drugs)
  const [testDrugA, setTestDrugA] = useState('');
  const [testDrugB, setTestDrugB] = useState('');
  const [sandboxResult, setSandboxResult] = useState<any>(null);

  // Gemini AI review states
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<AISafetyReport | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [needsGeminiKey, setNeedsGeminiKey] = useState(false);
  const [quickGeminiKey, setQuickGeminiKey] = useState('');

  // Active checks on current medications
  const activeInteractions = useMemo(() => checkInteractions(medications), [medications]);
  const activeOverdoseWarnings = useMemo(() => [...checkOverdose(medications), ...checkDuplicates(medications)], [medications]);

  const totalWarningsCount = activeInteractions.length + activeOverdoseWarnings.length;

  const handleRunSandboxCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testDrugA.trim() || !testDrugB.trim()) return;
    const result = testPairInteraction(testDrugA, testDrugB);
    setSandboxResult(result || { notFound: true });
  };

  const handleRunAiAnalysis = async () => {
    if (medications.length === 0) {
      setAiError('أضف دواءً واحداً على الأقل إلى قائمة أدويتك أولاً لتشغيل التحليل الذكي.');
      return;
    }
    setIsAiLoading(true);
    setAiError(null);
    setNeedsGeminiKey(false);
    try {
      const report = await analyzeMedicationSafetyWithAI(medications);
      setAiReport(report);
    } catch (err: any) {
      console.error(err);
      const msg = err?.message || 'تعذر تشغيل الفحص الذكي حالياً.';
      setAiError(msg);
      if (Capacitor.isNativePlatform() && (msg.includes('مفتاح Gemini') || msg.toLowerCase().includes('gemini key'))) {
        setNeedsGeminiKey(true);
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSaveQuickKeyAndAnalyze = async () => {
    if (!quickGeminiKey.trim()) return;
    await setDeviceGeminiKey(quickGeminiKey.trim());
    setQuickGeminiKey('');
    setNeedsGeminiKey(false);
    await handleRunAiAnalysis();
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Mandatory Medical Disclaimer Banner */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-s-4 border-s-amber-500 text-slate-700 dark:text-slate-300 flex items-start gap-4 shadow-xs transition-colors">
        <div className="p-2 rounded-xl text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
          <Shield3D className="w-7 h-7" />
        </div>
        <div className="text-xs sm:text-sm leading-relaxed">
          <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-1">
            إخلاء مسؤولية وتنبيه طبي وقائي
          </h4>
          <p className="text-slate-600 dark:text-slate-400">
            تنبيه: هذه الميزة تحذيرية واستطلاعية بهدف التوعية بالسلامة الدوائية ورصد الجرعات المرتفعة، 
            <strong>وليست بأي حال بديلاً عن المشورة الطبية المتخصصة أو توجيهات الطبيب والصيدلي</strong>. 
            لا تقم بتغيير جرعاتك أو إيقاف أي دواء دون مراجعة طبيبك المعالج مباشرة.
          </p>
        </div>
      </div>

      {/* Regimen Status Overview Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 transition-colors">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-chip-fg" />
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">
              حالة أمان قائمة أدويتك الحالية ({medications.length} أدوية)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            فحص آلي مستمر لجميع الأدوية المسجلة للتأكد من عدم وجود تفاعلات سلبية أو جرعات مفرطة
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          {totalWarningsCount === 0 ? (
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>لا توجد تفاعلات أو جرعات مفرطة مرصودة</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-2xl text-xs font-bold">
              <Warning3D className="w-6 h-6" />
              <span>تم رصد {totalWarningsCount} تنبيه أمان</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleRunAiAnalysis}
            disabled={isAiLoading}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            {isAiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>تحليل ذكي متقدم (Gemini AI)</span>
          </button>
        </div>
      </div>

      {/* Gemini AI Error Alert & Quick Key Setup (shown immediately below the button) */}
      {aiError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 text-xs sm:text-sm font-semibold border border-red-200 dark:border-red-900/60 space-y-3">
          <div className="flex items-center gap-2.5">
            <Warning3D className="w-6 h-6 shrink-0" />
            <span>{aiError}</span>
          </div>
          {needsGeminiKey && (
            <div className="pt-2 border-t border-red-200/70 dark:border-red-800/60 space-y-2">
              <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                يمكنك الحصول على مفتاح مجاني من <span className="font-mono font-bold">aistudio.google.com/apikey</span> ولصقه هنا مباشرة (يُحفظ مشفّراً على جهازك فقط):
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={quickGeminiKey}
                  onChange={e => setQuickGeminiKey(e.target.value)}
                  placeholder="AIza..."
                  className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={handleSaveQuickKeyAndAnalyze}
                  disabled={!quickGeminiKey.trim() || isAiLoading}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                >
                  حفظ وتحليل
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Gemini AI Comprehensive Analysis Report (shown immediately below the button) */}
      {aiReport && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-indigo-200 dark:border-indigo-900/60 shadow-md space-y-4 transition-colors">
          <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              تقرير الاستشارة السريرية الذكي (Gemini AI)
            </h3>
          </div>

          {/* AI text never replaces the rule-based warnings above */}
          <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/10 rounded-xl px-3 py-2">
            اقتراحات مولَّدة بالذكاء الاصطناعي، غير موثّقة طبياً وقد تكون خاطئة. لا تُلغي التنبيهات المؤكدة أدناه، ولا تغني عن الطبيب أو الصيدلي.
          </p>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-indigo-50/50 dark:bg-indigo-950/40 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/50">
            {aiReport.summary}
          </p>

          {aiReport.interactions && aiReport.interactions.length > 0 && (
            <div className="space-y-2">
              <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                ⚠️ التفاعلات الدوائية المرصودة عبر الذكاء الاصطناعي:
              </h5>
              <div className="space-y-2">
                {aiReport.interactions.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      item.level === 'عالي الخطورة'
                        ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200'
                        : item.level === 'متوسط'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{item.drugs}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/70 dark:bg-slate-900/60 border border-current/20 shrink-0">
                        {item.level}
                      </span>
                    </div>
                    <p className="leading-relaxed opacity-90">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {aiReport.foodWarnings && aiReport.foodWarnings.length > 0 && (
            <div className="space-y-2">
              <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                🥗 تنبيهات الأغذية والمشروبات المتداخلة:
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {aiReport.foodWarnings.map((food, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                    • {food}
                  </div>
                ))}
              </div>
            </div>
          )}

          {aiReport.timingAdvice && aiReport.timingAdvice.length > 0 && (
            <div className="space-y-2">
              <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                ⏰ نصائح التوقيت والفصل بين الجرعات:
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {aiReport.timingAdvice.map((t, idx) => (
                  <div key={idx} className="p-2.5 bg-teal-50 dark:bg-teal-950/40 rounded-xl text-xs text-teal-800 dark:text-teal-300 border border-teal-100 dark:border-teal-900/50">
                    • {t}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
            {aiReport.disclaimer}
          </div>
        </div>
      )}

      {/* Active Alerts List */}
      {totalWarningsCount > 0 && (
        <div className="space-y-4">
          <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-2">
            <Warning3D className="w-6 h-6" />
            <span>التنبيهات النشطة الخاصة بأدويتك:</span>
          </h4>

          {/* Overdose Warnings */}
          {activeOverdoseWarnings.map(od => (
            <div
              key={od.id}
              className="bg-amber-50 dark:bg-amber-950/30 rounded-3xl p-5 border border-amber-300/80 dark:border-amber-800/60 shadow-xs space-y-3 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-300 font-bold text-base">
                  <div className="p-2 bg-amber-500/20 dark:bg-amber-900/50 rounded-xl text-amber-800 dark:text-amber-300">
                    <Warning3D className="w-7 h-7" />
                  </div>
                  <span>
                    {od.kind === 'duplicate'
                      ? 'مادة فعالة مكررة'
                      : od.kind === 'combined'
                      ? 'مجموع نفس المادة الفعالة مرتفع'
                      : od.kind === 'units'
                      ? 'عدد أقراص غير معتاد'
                      : 'تحذير جرعة يومية مفرطة أو مرتفعة'}
                    : {od.medicationName}
                  </span>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                  {od.kind === 'duplicate' ? 'تحقق' : 'تنبيه جرعة زائدة'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200/90 leading-relaxed font-medium">
                {od.message}
              </p>

              <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300">
                <strong>التوجيه الطبي الموصى به:</strong> راجع الطبيب المعالج أو الصيدلي فوراً للتأكد من ملاءمة هذا التركيز لحالتك ووزنك، وتجنب مضاعفة الجرعات إذا نسيت موعداً سابقاً.
                <br />
                <span className="opacity-80">الحد المستخدم هو الحد العام للبالغين من نشرة الدواء، وقد يكون حدك الشخصي أقل (الكلى، الكبد، العمر، الوزن).</span>
              </div>
            </div>
          ))}

          {/* Drug-Drug Interactions */}
          {activeInteractions.map(inter => (
            <div
              key={inter.id}
              className={`rounded-3xl p-5 border shadow-xs space-y-3 transition-colors ${
                inter.severity === 'high'
                  ? 'bg-risk-tint border-risk-line text-slate-900 dark:text-red-100'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/60 text-amber-950 dark:text-amber-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 font-bold text-base">
                  <div
                    className={`p-2 rounded-xl ${
                      inter.severity === 'high' 
                        ? 'bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400' 
                        : 'bg-amber-200 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <Warning3D className="w-7 h-7" />
                  </div>
                  <span>{inter.title}</span>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    inter.severity === 'high'
                      ? 'bg-red-600 text-white'
                      : 'bg-amber-600 text-slate-950'
                  }`}
                >
                  {inter.severity === 'high' ? 'عالي الخطورة ⚠️' : 'تداخل متوسط'}
                </span>
              </div>

              <div className="text-xs text-slate-700 dark:text-slate-300 font-mono bg-white/70 dark:bg-slate-800/90 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 inline-block">
                التداخل بين: <span className="font-bold text-slate-900 dark:text-white">{inter.drugA}</span> ↔{' '}
                <span className="font-bold text-slate-900 dark:text-white">{inter.drugB}</span>
              </div>

              <p className="text-xs sm:text-sm leading-relaxed">{inter.description}</p>

              <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs space-y-1">
                <p className="text-slate-500 dark:text-slate-400 font-medium">الآلية الحيوية (Mechanism):</p>
                <p className="text-slate-700 dark:text-slate-300">{inter.mechanism}</p>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 font-bold text-teal-800 dark:text-teal-300">
                  💡 التوصية: {inter.recommendation}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dosage Monitor Limits Progress */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
          <Capsule3D className="w-7 h-7" />
          <span>مقياس ومعدل الجرعات اليومية مقارنة بالحدود الآمنة القياسية</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          يوضح استهلاكك اليومي المجدول لكل دواء مقارنة بالحد اليومي القياسي
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {medications.map(med => {
            const timesPerDay = med.times?.length || 0;
            const singleDose = med.strengthAmount || 0;
            const totalScheduled = timesPerDay * singleDose * (med.doseCount || 1);
            const maxSafe = getMedicationDailyDoseLimit(med);
            const hasLimit = maxSafe !== null && maxSafe > 0;
            const percentage = hasLimit ? Math.min(100, Math.round((totalScheduled / maxSafe) * 100)) : 0;
            const isExcess = hasLimit && totalScheduled > maxSafe;

            return (
              <div
                key={med.id}
                className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 space-y-2.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate">{med.name}</span>
                  <span
                    className={`text-xs font-bold font-mono px-2 py-0.5 rounded-lg border shrink-0 ${
                      isExcess 
                        ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800' 
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-transparent'
                    }`}
                  >
                    {hasLimit
                      ? `${totalScheduled} / ${maxSafe} ${med.strengthUnit}`
                      : `${totalScheduled} ${med.strengthUnit}`}
                  </span>
                </div>

                {hasLimit ? (
                  <>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isExcess ? 'bg-red-500' : percentage > 75 ? 'bg-amber-500' : 'bg-teal-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{timesPerDay} جرعات يومياً ({med.doseCount} وحدة بالمرة)</span>
                      <span className={isExcess ? 'text-red-600 dark:text-red-400 font-bold' : 'text-slate-600 dark:text-slate-400'}>
                        {percentage}% من الحد القياسي
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    <span>{timesPerDay > 0 ? `${timesPerDay} جرعات يومياً` : 'عند اللزوم'}</span>
                    <span className="text-slate-400 dark:text-slate-500">لا يوجد حد يومي قياسي محدد</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Drug Interaction Checker Sandbox */}
      <div className="bg-gradient-to-br from-[#00756C] to-[#00403E] text-white rounded-3xl p-6 shadow-xl space-y-5 border border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
            <ArrowRightLeft className="w-6 h-6 text-teal-300" />
          </div>
          <div>
            <h3 className="text-lg font-bold">فاحص التفاعلات التجريبي (Drug Interaction Sandbox)</h3>
            <p className="text-xs text-teal-200 mt-0.5">
              اختبر تداخل أي دواءين معاً فوراً — قاعدة بيانات محلية تشمل {KNOWN_DRUGS_COUNT} مجموعة دوائية و{INTERACTION_RULES_COUNT} تداخلاً حرجاً موثقاً
            </p>
          </div>
        </div>

        <form onSubmit={handleRunSandboxCheck} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-teal-100 mb-1">الدواء الأول:</label>
            <input
              type="text"
              value={testDrugA}
              onChange={e => setTestDrugA(e.target.value)}
              placeholder="مثال: إيبوبروفين / بروفين"
              className="w-full px-3.5 py-2.5 bg-white/10 dark:bg-slate-800/80 border border-white/20 dark:border-slate-700 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-teal-100 mb-1">الدواء الثاني:</label>
            <input
              type="text"
              value={testDrugB}
              onChange={e => setTestDrugB(e.target.value)}
              placeholder="مثال: أسبرين / وارفارين"
              className="w-full px-3.5 py-2.5 bg-white/10 dark:bg-slate-800/80 border border-white/20 dark:border-slate-700 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span>فحص التفاعل الآن</span>
            </button>
          </div>
        </form>

        {/* Sandbox Output */}
        {sandboxResult && (
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-xs sm:text-sm animate-in fade-in duration-300">
            {sandboxResult.notFound ? (
              <div className="flex items-center gap-2 text-teal-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  لم يتم العثور على تداخل حرج مسجل بين هذين الدواءين في قاعدة البيانات الحالية. احرص دائماً على استشارة الصيدلي.
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 text-base">
                    ⚠️ {sandboxResult.title}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/30 text-red-200 border border-red-400/40">
                    درجة الخطورة: {sandboxResult.severity === 'high' ? 'عالية' : 'متوسطة'}
                  </span>
                </div>
                <p className="text-white/90 leading-relaxed">{sandboxResult.description}</p>
                <p className="text-xs text-teal-200/90 pt-1 border-t border-white/10">
                  💡 {sandboxResult.recommendation}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
