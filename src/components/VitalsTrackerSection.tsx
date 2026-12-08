import React, { useState, useMemo } from 'react';
import { Activity, Droplets, HeartPulse, Plus, Scale, Trash2, Wind } from 'lucide-react';
import type { VitalReading, VitalType } from '../types/medication';
import { toLocalDateStr } from '../utils/date';
import { uiLocale } from '../i18n';

interface VitalsTrackerSectionProps {
  vitals: VitalReading[];
  onAddVital: (reading: VitalReading) => void;
  onDeleteVital: (id: string) => void;
}

interface VitalMeta {
  type: VitalType;
  label: string;
  unit: string;
  placeholder: string;
  secondaryPlaceholder?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentBg: string;
  accentText: string;
}

export const VITAL_META: Record<VitalType, VitalMeta> = {
  blood_pressure: {
    type: 'blood_pressure',
    label: 'ضغط الدم',
    unit: 'mmHg',
    placeholder: 'الانقباضي (مثال: 120)',
    secondaryPlaceholder: 'الانبساطي (مثال: 80)',
    icon: HeartPulse,
    accentBg: 'bg-rose-50 dark:bg-rose-950/40',
    accentText: 'text-rose-600 dark:text-rose-400',
  },
  blood_sugar: {
    type: 'blood_sugar',
    label: 'سكر الدم',
    unit: 'mg/dL',
    placeholder: 'مثال: 105',
    icon: Droplets,
    accentBg: 'bg-amber-50 dark:bg-amber-950/40',
    accentText: 'text-amber-600 dark:text-amber-400',
  },
  weight: {
    type: 'weight',
    label: 'الوزن',
    unit: 'كغ',
    placeholder: 'مثال: 74.5',
    icon: Scale,
    accentBg: 'bg-teal-50 dark:bg-teal-950/40',
    accentText: 'text-teal-600 dark:text-teal-400',
  },
  heart_rate: {
    type: 'heart_rate',
    label: 'نبض القلب',
    unit: 'نبضة/د',
    placeholder: 'مثال: 72',
    icon: Activity,
    accentBg: 'bg-indigo-50 dark:bg-indigo-950/40',
    accentText: 'text-indigo-600 dark:text-indigo-400',
  },
  oxygen: {
    type: 'oxygen',
    label: 'أكسجين الدم (SpO2)',
    unit: '%',
    placeholder: 'مثال: 98',
    icon: Wind,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    accentText: 'text-emerald-600 dark:text-emerald-400',
  },
};

export function formatVitalValue(v: VitalReading): string {
  if (v.type === 'blood_pressure' && v.secondaryValue !== undefined) {
    return `${v.value}/${v.secondaryValue} ${v.unit}`;
  }
  return `${v.value} ${v.unit}`;
}

function getVitalStatus(v: VitalReading): { label: string; tone: 'ok' | 'warn' | 'alert' } | null {
  switch (v.type) {
    case 'blood_pressure': {
      const sys = v.value;
      const dia = v.secondaryValue ?? 80;
      if (sys >= 140 || dia >= 90) return { label: 'مرتفع', tone: 'alert' };
      if (sys >= 130 || dia >= 85) return { label: 'حدّي', tone: 'warn' };
      if (sys < 90 || dia < 60) return { label: 'منخفض', tone: 'warn' };
      return { label: 'طبيعي', tone: 'ok' };
    }
    case 'blood_sugar': {
      if (v.value >= 180) return { label: 'مرتفع', tone: 'alert' };
      if (v.value < 70) return { label: 'منخفض', tone: 'alert' };
      if (v.value > 140) return { label: 'فوق الطبيعي', tone: 'warn' };
      return { label: 'ضمن النطاق', tone: 'ok' };
    }
    case 'heart_rate': {
      if (v.value > 100) return { label: 'متسارع', tone: 'warn' };
      if (v.value < 55) return { label: 'بطيء', tone: 'warn' };
      return { label: 'طبيعي', tone: 'ok' };
    }
    case 'oxygen': {
      if (v.value < 92) return { label: 'منخفض', tone: 'alert' };
      if (v.value < 95) return { label: 'حدّي', tone: 'warn' };
      return { label: 'طبيعي', tone: 'ok' };
    }
    default:
      return null;
  }
}

export const VitalsTrackerSection: React.FC<VitalsTrackerSectionProps> = ({
  vitals,
  onAddVital,
  onDeleteVital,
}) => {
  const [selectedType, setSelectedType] = useState<VitalType>('blood_pressure');
  const [primaryInput, setPrimaryInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [notes, setNotes] = useState('');
  const [filterType, setFilterType] = useState<'all' | VitalType>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const meta = VITAL_META[selectedType];

  const latestByType = useMemo(() => {
    const map: Partial<Record<VitalType, VitalReading>> = {};
    for (const v of vitals) {
      if (!map[v.type]) {
        map[v.type] = v;
      }
    }
    return map;
  }, [vitals]);

  const filteredVitals = useMemo(() => {
    return vitals.filter(v => filterType === 'all' || v.type === filterType);
  }, [vitals, filterType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const val = Number(primaryInput);
    if (!primaryInput.trim() || Number.isNaN(val) || val <= 0) {
      setErrorMsg('يرجى إدخال قيمة رقمية صالحة.');
      return;
    }

    let secVal: number | undefined;
    if (selectedType === 'blood_pressure') {
      secVal = Number(secondaryInput);
      if (!secondaryInput.trim() || Number.isNaN(secVal) || secVal <= 0) {
        setErrorMsg('يرجى إدخال الضغط الانبساطي أيضاً (مثل 80).');
        return;
      }
    }

    const now = new Date();
    const reading: VitalReading = {
      id: `vital-${Date.now()}`,
      type: selectedType,
      value: val,
      ...(secVal !== undefined ? { secondaryValue: secVal } : {}),
      unit: meta.unit,
      date: toLocalDateStr(now),
      recordedAt: now.toISOString(),
      notes: notes.trim() || undefined,
    };

    onAddVital(reading);
    setPrimaryInput('');
    setSecondaryInput('');
    setNotes('');
  };

  return (
    <div className="space-y-5">
      {/* Latest Vitals Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {(Object.keys(VITAL_META) as VitalType[]).map(type => {
          const item = VITAL_META[type];
          const Icon = item.icon;
          const latest = latestByType[type];
          const status = latest ? getVitalStatus(latest) : null;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`bg-white dark:bg-slate-900 rounded-2xl p-3.5 border text-right transition-all cursor-pointer ${
                selectedType === type
                  ? 'border-teal-500 ring-2 ring-teal-500/20 shadow-sm'
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-teal-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className={`p-2 rounded-xl ${item.accentBg} ${item.accentText}`}>
                  <Icon className="w-4 h-4" />
                </div>
                {status && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      status.tone === 'alert'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : status.tone === 'warn'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {status.label}
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-400 truncate">{item.label}</p>
              <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-0.5 truncate">
                {latest ? formatVitalValue(latest) : '—'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Quick Add Vital Reading Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-teal-600" />
            <span>تسجيل قياس جديد ({meta.label})</span>
          </h3>
          <span className="text-[11px] font-bold text-muted bg-chip px-2.5 py-1 rounded-lg">{meta.unit}</span>
        </div>

        <div className={`grid grid-cols-1 ${selectedType === 'blood_pressure' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
          <input
            type="number"
            step="any"
            min="0"
            value={primaryInput}
            onChange={e => setPrimaryInput(e.target.value)}
            placeholder={meta.placeholder}
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          {selectedType === 'blood_pressure' && (
            <input
              type="number"
              step="any"
              min="0"
              value={secondaryInput}
              onChange={e => setSecondaryInput(e.target.value)}
              placeholder={meta.secondaryPlaceholder}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          )}

          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="ملاحظة اختيارية (صائم، بعد الأكل، قبل الدواء...)"
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {errorMsg && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{errorMsg}</p>}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-muted">
            تُدرج هذه القياسات تلقائياً في تقرير الطبيب PDF والنسخة الاحتياطية المشفّرة.
          </p>
          <button
            type="submit"
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>حفظ القياس</span>
          </button>
        </div>
      </form>

      {/* Filter & Readings History */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              filterType === 'all'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            الكل ({vitals.length})
          </button>
          {(Object.keys(VITAL_META) as VitalType[]).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                filterType === t
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {VITAL_META[t].label}
            </button>
          ))}
        </div>

        {filteredVitals.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center border border-slate-200/80 dark:border-slate-800">
            <HeartPulse className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">لا توجد قياسات مسجلة بعد</p>
            <p className="text-xs text-muted mt-1">سجّل ضغط الدم أو السكر أو الوزن لمتابعة صحتك ومشاركتها مع طبيبك.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredVitals.map(v => {
              const item = VITAL_META[v.type];
              const Icon = item.icon;
              const status = getVitalStatus(v);
              const dateDisplay = new Date(v.recordedAt).toLocaleString(uiLocale(), {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 p-3.5 sm:px-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-xl shrink-0 ${item.accentBg} ${item.accentText}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{item.label}</span>
                        <span className="font-mono font-black text-sm text-teal-700 dark:text-teal-300">
                          {formatVitalValue(v)}
                        </span>
                        {status && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              status.tone === 'alert'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : status.tone === 'warn'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {status.label}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted mt-0.5 truncate">
                        {dateDisplay}
                        {v.notes ? ` · ${v.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteVital(v.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer shrink-0"
                    title="حذف هذا القياس"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
