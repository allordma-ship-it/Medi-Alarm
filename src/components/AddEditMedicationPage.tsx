import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, 
  Plus, 
  Trash2, 
  Clock, 
  Pill, 
  AlertTriangle, 
  Sparkles, 
  Package, 
  Check, 
  Repeat,
  Calendar 
} from 'lucide-react';
import type { Medication, MedicationForm, FoodInstruction, FrequencyType } from '../types/medication';
import { testPairInteraction } from '../services/drugInteractions';
import { toLocalDateStr } from '../utils/date';
import { Capsule3D, Clock3D, Warning3D } from './Icon3D';

interface AddEditMedicationPageProps {
  onBack: () => void;
  onSave: (medication: Medication) => void;
  existingMedication?: Medication | null;
  currentMedications: Medication[];
}

const MED_FORMS: Array<{ id: MedicationForm; label: string; icon: string }> = [
  { id: 'tablet', label: 'قرص دائري', icon: '⚪' },
  { id: 'capsule', label: 'كبسولة', icon: '💊' },
  { id: 'syrup', label: 'شراب', icon: '🧪' },
  { id: 'drops', label: 'قطرات', icon: '💧' },
  { id: 'injection', label: 'حقنة', icon: '💉' },
  { id: 'inhaler', label: 'بخاخ استنشاق', icon: '🫁' },
  { id: 'cream', label: 'مرهم / كريم', icon: '🧴' },
  { id: 'other', label: 'أخرى', icon: '🩺' },
];

const FOOD_INSTRUCTIONS: Array<{ id: FoodInstruction; label: string }> = [
  { id: 'after_meal', label: 'بعد الأكل مباشرة' },
  { id: 'before_meal', label: 'قبل الأكل بنصف ساعة' },
  { id: 'with_meal', label: 'مع الوجبة' },
  { id: 'empty_stomach', label: 'على معدة فارغة' },
  { id: 'anytime', label: 'في أي وقت' },
];

const FREQUENCIES: Array<{ id: FrequencyType; label: string }> = [
  { id: 'daily', label: 'يومياً' },
  { id: 'every_other_day', label: 'يوم بعد يوم' },
  { id: 'specific_days', label: 'أيام محددة' },
  { id: 'as_needed', label: 'عند الحاجة' },
];

// 0 = Sunday … 6 = Saturday (Date.getDay())
const WEEK_DAYS: Array<{ id: number; label: string }> = [
  { id: 6, label: 'السبت' },
  { id: 0, label: 'الأحد' },
  { id: 1, label: 'الاثنين' },
  { id: 2, label: 'الثلاثاء' },
  { id: 3, label: 'الأربعاء' },
  { id: 4, label: 'الخميس' },
  { id: 5, label: 'الجمعة' },
];

const PRESET_COLORS = [
  '#0284c7', // Sky Blue
  '#0d9488', // Teal
  '#16a34a', // Emerald Green
  '#d97706', // Amber
  '#dc2626', // Rose Red
  '#7c3aed', // Purple
  '#db2777', // Pink
  '#475569', // Slate
];

export const AddEditMedicationPage: React.FC<AddEditMedicationPageProps> = ({
  onBack,
  onSave,
  existingMedication,
  currentMedications,
}) => {
  const [name, setName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [form, setForm] = useState<MedicationForm>('tablet');
  const [strengthAmount, setStrengthAmount] = useState<number>(500);
  const [strengthUnit, setStrengthUnit] = useState<string>('ملغ');
  const [doseCount, setDoseCount] = useState<number>(1);
  const [instructions, setInstructions] = useState<FoodInstruction>('after_meal');
  const [frequency, setFrequency] = useState<FrequencyType>('daily');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [startDate, setStartDate] = useState<string>(toLocalDateStr());
  const [endDate, setEndDate] = useState<string>('');
  const [times, setTimes] = useState<string[]>(['08:00', '20:00']);
  const timePickerRef = useRef<HTMLInputElement>(null);
  const [stock, setStock] = useState<number>(30);
  const [packSize, setPackSize] = useState<number>(30);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(5);
  const [color, setColor] = useState<string>(PRESET_COLORS[0]);
  const [notes, setNotes] = useState('');
  const [maxDailyDose, setMaxDailyDose] = useState<number | undefined>(undefined);

  // Live interaction warning detector while typing
  const [liveWarnings, setLiveWarnings] = useState<string[]>([]);

  useEffect(() => {
    if (existingMedication) {
      setName(existingMedication.name);
      setGenericName(existingMedication.genericName || '');
      setForm(existingMedication.form);
      setStrengthAmount(existingMedication.strengthAmount);
      setStrengthUnit(existingMedication.strengthUnit);
      setDoseCount(existingMedication.doseCount);
      setInstructions(existingMedication.instructions);
      setFrequency(existingMedication.frequency || 'daily');
      setDaysOfWeek(existingMedication.daysOfWeek || []);
      setStartDate(existingMedication.startDate || toLocalDateStr());
      setEndDate(existingMedication.endDate || '');
      setTimes(existingMedication.times || ['08:00']);
      setStock(existingMedication.stock);
      setPackSize(existingMedication.packSize || 30);
      setLowStockThreshold(existingMedication.lowStockThreshold);
      setColor(existingMedication.color || PRESET_COLORS[0]);
      setNotes(existingMedication.notes || '');
      setMaxDailyDose(existingMedication.maxDailyDose);
    } else {
      setName('');
      setGenericName('');
      setForm('tablet');
      setStrengthAmount(500);
      setStrengthUnit('ملغ');
      setDoseCount(1);
      setInstructions('after_meal');
      setFrequency('daily');
      setDaysOfWeek([]);
      setStartDate(toLocalDateStr());
      setEndDate('');
      setTimes(['08:00', '20:00']);
      setStock(30);
      setLowStockThreshold(5);
      setColor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
      setNotes('');
      setMaxDailyDose(undefined);
    }
  }, [existingMedication]);

  // Check live interactions against other current medications
  useEffect(() => {
    if (!name.trim()) {
      setLiveWarnings([]);
      return;
    }

    const warnings: string[] = [];
    const others = currentMedications.filter(m => !existingMedication || m.id !== existingMedication.id);

    for (const other of others) {
      const interaction = testPairInteraction(`${name} ${genericName}`, `${other.name} ${other.genericName || ''}`);
      if (interaction) {
        warnings.push(`تحذير تداخل (${interaction.severity === 'high' ? 'عالي الخطورة' : 'متوسط'}): ${interaction.title} مع الدواء الحالي "${other.name}".`);
      }
    }

    setLiveWarnings(warnings);
  }, [name, genericName, currentMedications, existingMedication]);

  // Opens the system clock; the chosen time is added right away ("Set" = done)
  const openTimePicker = () => {
    const input = timePickerRef.current;
    if (!input) return;
    input.value = '';
    try {
      input.showPicker();
    } catch {
      input.focus();
      input.click();
    }
  };

  const handleTimePicked = (value: string) => {
    if (!/^\d{2}:\d{2}$/.test(value)) return;
    setTimes(prev => (prev.includes(value) ? prev : [...prev, value].sort()));
    if (timePickerRef.current) timePickerRef.current.value = '';
  };

  const handleRemoveTime = (timeToRemove: string) => {
    if (times.length <= 1) return;
    setTimes(times.filter(t => t !== timeToRemove));
  };

  const toggleDay = (day: number) => {
    setDaysOfWeek(prev => (prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()));
  };

  const scheduleError =
    frequency === 'specific_days' && daysOfWeek.length === 0
      ? 'اختر يوماً واحداً على الأقل.'
      : endDate && endDate < startDate
      ? 'تاريخ النهاية يجب أن يكون بعد تاريخ البدء.'
      : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || scheduleError) return;

    const payload: Medication = {
      id: existingMedication?.id || `med-${Date.now()}`,
      name: name.trim(),
      genericName: genericName.trim() || undefined,
      form,
      strengthAmount: Number(strengthAmount) || 0,
      strengthUnit,
      doseCount: Number(doseCount) || 1,
      times,
      instructions,
      frequency,
      daysOfWeek: frequency === 'specific_days' ? daysOfWeek : undefined,
      startDate: startDate || toLocalDateStr(),
      endDate: endDate || undefined,
      stock: Number(stock) || 0,
      packSize: Number(packSize) > 0 ? Number(packSize) : 30,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      color,
      notes: notes.trim() || undefined,
      maxDailyDose: maxDailyDose ? Number(maxDailyDose) : undefined,
      createdAt: existingMedication?.createdAt || new Date().toISOString(),
    };

    onSave(payload);
    onBack();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24 animate-in fade-in duration-200">
      {/* Top Page Header with Return Button */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-colors cursor-pointer flex items-center justify-center"
            title="الرجوع إلى صفحة أدويتي"
          >
            <ArrowRight className="w-5 h-5 ltr:rotate-180" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              {existingMedication ? 'تعديل بيانات الدواء' : 'إضافة دواء جديد إلى خزانتي'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              صفحة كاملة لإدخال الوصفة الطبية، المواعيد، وجرعات الأمان بدقة
            </p>
          </div>
        </div>

      </div>

      {/* Main Full Page Form Card */}
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-8">
        {/* Live Warning Banner */}
        {liveWarnings.length > 0 && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
              <Warning3D className="w-7 h-7 shrink-0" />
              <span>تنبيه تداخل دوائي مباشر تم رصده:</span>
            </div>
            {liveWarnings.map((w, idx) => (
              <p key={idx} className="text-xs sm:text-sm leading-relaxed pr-7">
                {w}
              </p>
            ))}
          </div>
        )}

        {/* Section 1: Names */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-teal-800 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Capsule3D className="w-6 h-6" />
            <span>بيانات اسم الدواء والمادة الفعالة</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                اسم الدواء التجاري <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="مثال: بنادول أدفانس، جلوكوفاج، كونكور..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                المادة الفعالة / الاسم العلمي (مهم لرصد التفاعلات والجرعات)
              </label>
              <input
                type="text"
                value={genericName}
                onChange={e => setGenericName(e.target.value)}
                placeholder="مثال: Paracetamol, Metformin, Bisoprolol..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all font-sans"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Form and Dosage */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-teal-800 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Sparkles className="w-4 h-4" />
            <span>شكل الدواء وقوة الجرعة</span>
          </h3>

          {/* Form Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2.5">
              اختر شكل الدواء:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MED_FORMS.map(item => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setForm(item.id)}
                  className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    form === item.id
                      ? 'border-teal-500 bg-teal-50 text-teal-900 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Strength & Units */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                تركيز الجرعة
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={strengthAmount}
                onChange={e => setStrengthAmount(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                وحدة القياس
              </label>
              <select
                value={strengthUnit}
                onChange={e => setStrengthUnit(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white cursor-pointer"
              >
                <option value="ملغ">ملغ (mg)</option>
                <option value="غرام">غرام (g)</option>
                <option value="مل">مل (ml)</option>
                <option value="ميكروغرام">ميكروغرام (mcg)</option>
                <option value="وحدة دولية (IU)">وحدة دولية (IU)</option>
                <option value="قطرات">قطرات</option>
                <option value="بخات">بخات</option>
                <option value="قرص">قرص</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الكمية في الجرعة الواحدة
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={doseCount}
                onChange={e => setDoseCount(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Food Instructions */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-teal-800 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Clock3D className="w-6 h-6" />
            <span>تعليمات الأكل ومواعيد الجرعات</span>
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2.5">
              متى يؤخذ الدواء بالنسبة للوجبات:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FOOD_INSTRUCTIONS.map(ins => (
                <button
                  type="button"
                  key={ins.id}
                  onClick={() => setInstructions(ins.id)}
                  className={`p-3 rounded-2xl border text-xs font-medium text-center transition-all cursor-pointer ${
                    instructions === ins.id
                      ? 'border-teal-500 bg-teal-50 text-teal-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {ins.label}
                </button>
              ))}
            </div>
          </div>

          {/* Repeat pattern & treatment period */}
          <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200/80 space-y-4">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Repeat className="w-4 h-4 text-teal-600" />
              <span>تكرار الدواء:</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FREQUENCIES.map(f => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setFrequency(f.id)}
                  className={`p-3 rounded-2xl border text-xs font-medium text-center transition-all cursor-pointer ${
                    frequency === f.id
                      ? 'border-teal-600 bg-teal-600 text-white font-bold shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {frequency === 'specific_days' && (
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700">أيام الأسبوع:</span>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map(d => (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => toggleDay(d.id)}
                      aria-pressed={daysOfWeek.includes(d.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        daysOfWeek.includes(d.id)
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {frequency === 'every_other_day' && (
              <p className="text-xs text-slate-500">يبدأ العد من تاريخ البدء: يوم نعم ويوم لا.</p>
            )}
            {frequency === 'as_needed' && (
              <p className="text-xs text-slate-500">لن يرن منبه لهذا الدواء. سجّل الجرعة يدوياً عند تناولها.</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">تاريخ البدء</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value || toLocalDateStr())}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">تاريخ النهاية (اختياري)</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  {endDate && (
                    <button
                      type="button"
                      onClick={() => setEndDate('')}
                      className="px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      مستمر
                    </button>
                  )}
                </div>
                {!endDate && <p className="text-[11px] text-slate-500 mt-1">بدون تاريخ نهاية: علاج مستمر.</p>}
              </div>
            </div>

            {scheduleError && (
              <p className="text-xs font-bold text-red-600 flex items-center gap-1.5">
                <Warning3D className="w-6 h-6" />
                <span>{scheduleError}</span>
              </p>
            )}
          </div>

          {/* Schedule Times */}
          <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock3D className="w-6 h-6" />
                <span>مواعيد الجرعات خلال اليوم ({times.length} مرات في اليوم):</span>
              </label>
              <span className="text-xs text-slate-500">نظام 24 ساعة</span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {times.map(t => (
                <div
                  key={t}
                  className="flex items-center gap-2.5 bg-white px-3.5 py-2 rounded-2xl border border-teal-200 text-teal-900 font-mono text-sm font-bold shadow-xs"
                >
                  <span>{t}</span>
                  {times.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTime(t)}
                      className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      title="حذف هذا الموعد"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="relative pt-2">
              <button
                type="button"
                onClick={openTimePicker}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة موعد</span>
              </button>
              {/* Native time picker, opened by the button above */}
              <input
                ref={timePickerRef}
                type="time"
                aria-label="إضافة موعد"
                tabIndex={-1}
                onChange={e => handleTimePicked(e.target.value)}
                className="absolute bottom-0 start-0 w-px h-px opacity-0 pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Inventory and Safety Limits */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-teal-800 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Package className="w-4 h-4" />
            <span>المخزون والحد الأقصى الآمن</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-slate-700 font-bold mb-1.5">
                الكمية الحالية المتوفرة (أقراص / عبوات)
              </label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={e => setStock(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-700 font-bold mb-1.5">
                حجم العبوة المعتاد (لإعادة التعبئة بضغطة)
              </label>
              <input
                type="number"
                min="1"
                value={packSize}
                onChange={e => setPackSize(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
              <div className="flex items-center gap-1.5 mt-1.5">
                {[14, 28, 30, 60].map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPackSize(preset)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold font-mono transition-colors cursor-pointer ${
                      packSize === preset
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-700 font-bold mb-1.5">
                تنبيه إعادة الشراء عندما يتبقى أقل من:
              </label>
              <input
                type="number"
                min="1"
                value={lowStockThreshold}
                onChange={e => setLowStockThreshold(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-700 font-bold mb-1.5">
                الحد اليومي الأقصى الآمن (اختياري بـ {strengthUnit})
              </label>
              <input
                type="number"
                min="0"
                value={maxDailyDose || ''}
                onChange={e => setMaxDailyDose(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="مثال: 4000 للباراسيتامول"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Color and Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              لون تمييز بطاقة الدواء
            </label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {PRESET_COLORS.map(c => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                    color === c ? 'scale-125 ring-3 ring-offset-2 ring-slate-400' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ملاحظات أو توصيات الطبيب المعالج
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="مثال: يؤخذ مع كأس ماء كبير، تجنب التعرض المباشر للشمس..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white resize-none"
            />
          </div>
        </div>

        {/* Form Footer: the only save button, stays visible while scrolling */}
        <div className="sticky bottom-24 z-20 -mx-2 px-3 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-line rounded-2xl shadow-lg flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-2xl transition-colors cursor-pointer"
          >
            إلغاء والعودة
          </button>

          <button
            type="submit"
            className="px-8 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-teal-600/20 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2"
          >
            <Check className="w-5 h-5" />
            <span>{existingMedication ? 'حفظ التعديلات' : 'حفظ الدواء'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
