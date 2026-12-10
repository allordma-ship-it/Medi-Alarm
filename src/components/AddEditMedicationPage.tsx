import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Plus,
  Trash2,
  Sparkles,
  Package,
  Check,
  Repeat,
  Camera,
  Image as ImageIcon,
  Loader2,
  ChevronDown,
  KeyRound,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import type { Medication, MedicationForm, FoodInstruction, FrequencyType } from '../types/medication';
import { testPairInteraction } from '../services/drugInteractions';
import {
  compressImageForAI,
  getDeviceGeminiKey,
  scanMedicationBoxWithAI,
  setDeviceGeminiKey,
} from '../services/geminiSafety';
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
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [stock, setStock] = useState<number>(30);
  const [packSize, setPackSize] = useState<number>(30);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(5);
  const [color, setColor] = useState<string>(PRESET_COLORS[0]);
  const [notes, setNotes] = useState('');
  const [maxDailyDose, setMaxDailyDose] = useState<number | undefined>(undefined);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(!!existingMedication);

  // AI Box Scan state
  const [isScanning, setIsScanning] = useState(false);
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [needsKeySetup, setNeedsKeySetup] = useState(false);
  const [inlineApiKey, setInlineApiKey] = useState('');
  const [pendingScanFile, setPendingScanFile] = useState<File | null>(null);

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
      setShowAdvanced(true);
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
      setPackSize(30);
      setLowStockThreshold(5);
      setColor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
      setNotes('');
      setMaxDailyDose(undefined);
      setShowAdvanced(false);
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

  const runBoxScan = async (file: File) => {
    setScanError(null);
    setScanSuccess(null);
    setNeedsKeySetup(false);
    setIsScanning(true);

    try {
      const { base64, mimeType, previewUrl } = await compressImageForAI(file);
      setScanPreview(previewUrl);

      if (Capacitor.isNativePlatform()) {
        const key = await getDeviceGeminiKey();
        if (!key) {
          setPendingScanFile(file);
          setNeedsKeySetup(true);
          setIsScanning(false);
          return;
        }
      }

      const detected = await scanMedicationBoxWithAI(base64, mimeType);

      // Auto-fill form fields from AI result
      setName(detected.name);
      if (detected.genericName) setGenericName(detected.genericName);
      if (detected.form) setForm(detected.form);
      if (detected.strengthAmount) setStrengthAmount(detected.strengthAmount);
      if (detected.strengthUnit) setStrengthUnit(detected.strengthUnit);
      if (detected.packSize) {
        setPackSize(detected.packSize);
        if (!existingMedication) setStock(detected.packSize);
      }
      if (detected.instructions) setInstructions(detected.instructions);
      if (detected.notes && !notes.trim()) setNotes(detected.notes);

      const summaryParts = [
        detected.name,
        detected.strengthAmount ? `${detected.strengthAmount} ${detected.strengthUnit || ''}`.trim() : '',
        detected.genericName ? `(${detected.genericName})` : '',
      ].filter(Boolean);

      setScanSuccess(`تم التعرف على الدواء وتعبئة الحقول تلقائياً: ${summaryParts.join(' — ')}. راجع البيانات والمواعيد ثم اضغط حفظ.`);
      setPendingScanFile(null);
    } catch (err: any) {
      const msg = err?.message || 'تعذر قراءة صورة العلبة. حاول التقاط صورة أوضح.';
      setScanError(msg);
      if (Capacitor.isNativePlatform() && /مفتاح Gemini/i.test(msg)) {
        setPendingScanFile(file);
        setNeedsKeySetup(true);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void runBoxScan(file);
  };

  const handleSaveInlineKey = async () => {
    const trimmed = inlineApiKey.trim();
    if (!trimmed) return;
    await setDeviceGeminiKey(trimmed);
    setInlineApiKey('');
    setNeedsKeySetup(false);
    setScanError(null);
    if (pendingScanFile) {
      void runBoxScan(pendingScanFile);
    }
  };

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
    <div className="max-w-4xl mx-auto space-y-5 pb-32 animate-in fade-in duration-200">
      {/* Top Page Header with Return Button */}
      <div className="bg-surface rounded-3xl p-4 sm:p-5 border border-line shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 bg-chip hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl transition-colors cursor-pointer flex items-center justify-center"
            title="الرجوع إلى صفحة أدويتي"
          >
            <ArrowRight className="w-5 h-5 ltr:rotate-180" />
          </button>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {existingMedication ? 'تعديل بيانات الدواء' : 'إضافة دواء جديد'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              صوّر علبة الدواء للتعبئة التلقائية أو أدخل البيانات يدوياً
            </p>
          </div>
        </div>
      </div>

      {/* Smart AI Box Scan Card */}
      <div className="bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 rounded-3xl p-4 sm:p-5 text-white shadow-lg shadow-teal-900/15 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/20">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black flex items-center gap-1.5">
                <span>مسح علبة الدواء بالكاميرا</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white">
                  AI ذكي
                </span>
              </h3>
              <p className="text-xs text-teal-50/90 mt-0.5">
                يقرأ الاسم، المادة الفعالة، العيار، والشكل الدوائي تلقائياً من أي علبة
              </p>
            </div>
          </div>

          {scanPreview && !isScanning && (
            <button
              type="button"
              onClick={() => {
                setScanPreview(null);
                setScanSuccess(null);
                setScanError(null);
              }}
              className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              title="إخفاء المعاينة"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Hidden file inputs for Camera & Gallery */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageSelected}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelected}
          className="hidden"
        />

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => cameraInputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white text-teal-800 font-black text-xs sm:text-sm shadow-sm hover:bg-teal-50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            <span>{isScanning ? 'جاري القراءة...' : 'تصوير العلبة'}</span>
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={() => galleryInputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm border border-white/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            <ImageIcon className="w-4 h-4" />
            <span>من المعرض</span>
          </button>
        </div>

        {/* Preview & Status */}
        {(scanPreview || scanSuccess || scanError) && (
          <div className="rounded-2xl bg-white/12 backdrop-blur-xs border border-white/20 p-3 flex items-start gap-3">
            {scanPreview && (
              <img
                src={scanPreview}
                alt="معاينة علبة الدواء"
                className="w-14 h-14 rounded-xl object-cover border border-white/30 shrink-0"
              />
            )}
            <div className="flex-1 min-w-0 text-xs leading-relaxed">
              {isScanning && (
                <div className="flex items-center gap-2 text-white font-bold">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>جاري قراءة بيانات الدواء من الصورة بالذكاء الاصطناعي...</span>
                </div>
              )}
              {scanSuccess && (
                <div className="flex items-start gap-2 text-emerald-100 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-200" />
                  <span>{scanSuccess}</span>
                </div>
              )}
              {scanError && (
                <div className="text-amber-100 font-bold">{scanError}</div>
              )}
            </div>
          </div>
        )}

        {/* Inline Gemini API Key setup if missing on Android */}
        {needsKeySetup && (
          <div className="rounded-2xl bg-slate-950/35 border border-white/20 p-3 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-100">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>أدخل مفتاح Gemini المجاني مرة واحدة لتفعيل المسح الذكي:</span>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={inlineApiKey}
                onChange={e => setInlineApiKey(e.target.value)}
                placeholder="AIza..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-mono focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveInlineKey}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer shrink-0"
              >
                حفظ ومسح
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Full Page Form Card */}
      <form onSubmit={handleSubmit} className="bg-surface rounded-3xl p-5 sm:p-7 border border-line shadow-xs space-y-7">
        {/* Live Warning Banner */}
        {liveWarnings.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200 text-sm">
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
          <h3 className="text-sm font-black text-teal-800 dark:text-teal-300 flex items-center gap-2 pb-2 border-b border-line">
            <Capsule3D className="w-6 h-6" />
            <span>1. اسم الدواء والمادة الفعالة</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                اسم الدواء التجاري <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="مثال: بنادول أدفانس، جلوكوفاج، كونكور..."
                className="w-full px-4 py-3 bg-chip border border-line rounded-2xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-surface transition-all font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                المادة الفعالة / الاسم العلمي (لرصد التفاعلات)
              </label>
              <input
                type="text"
                value={genericName}
                onChange={e => setGenericName(e.target.value)}
                placeholder="مثال: Paracetamol, Metformin, Bisoprolol..."
                className="w-full px-4 py-3 bg-chip border border-line rounded-2xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-surface transition-all font-sans"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Form and Dosage */}
        <div className="space-y-4">
          <h3 className="text-sm font-black text-teal-800 dark:text-teal-300 flex items-center gap-2 pb-2 border-b border-line">
            <Sparkles className="w-4 h-4" />
            <span>2. شكل الدواء وقوة الجرعة</span>
          </h3>

          {/* Form Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              اختر شكل الدواء:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MED_FORMS.map(item => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setForm(item.id)}
                  className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    form === item.id
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 shadow-xs'
                      : 'border-line bg-chip text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Strength & Units */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                العيار
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={strengthAmount}
                onChange={e => setStrengthAmount(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-surface"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الوحدة
              </label>
              <select
                value={strengthUnit}
                onChange={e => setStrengthUnit(e.target.value)}
                className="w-full px-2.5 py-2.5 bg-chip border border-line rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-surface cursor-pointer"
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
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                حبات/جرعة
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={doseCount}
                onChange={e => setDoseCount(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-surface"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Food Instructions & Schedule */}
        <div className="space-y-4">
          <h3 className="text-sm font-black text-teal-800 dark:text-teal-300 flex items-center gap-2 pb-2 border-b border-line">
            <Clock3D className="w-6 h-6" />
            <span>3. مواعيد الجرعات وتعليمات الأكل</span>
          </h3>

          {/* Schedule Times (front and center) */}
          <div className="p-4 bg-chip rounded-2xl border border-line space-y-3.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Clock3D className="w-5 h-5" />
                <span>مواعيد الجرعات خلال اليوم ({times.length} مرات):</span>
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">نظام 24 ساعة</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {times.map(t => (
                <div
                  key={t}
                  className="flex items-center gap-2 bg-surface px-3.5 py-2 rounded-2xl border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 font-mono text-sm font-bold shadow-xs"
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

              <div className="relative">
                <button
                  type="button"
                  onClick={openTimePicker}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-2xl transition-colors cursor-pointer"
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

          {/* Food Instructions */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              بالنسبة للوجبات:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FOOD_INSTRUCTIONS.map(ins => (
                <button
                  type="button"
                  key={ins.id}
                  onClick={() => setInstructions(ins.id)}
                  className={`p-2.5 rounded-2xl border text-xs font-medium text-center transition-all cursor-pointer ${
                    instructions === ins.id
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 font-bold shadow-xs'
                      : 'border-line bg-chip text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {ins.label}
                </button>
              ))}
            </div>
          </div>

          {/* Repeat pattern */}
          <div className="p-4 bg-chip rounded-2xl border border-line space-y-3.5">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Repeat className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>تكرار الدواء:</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FREQUENCIES.map(f => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setFrequency(f.id)}
                  className={`p-2.5 rounded-2xl border text-xs font-medium text-center transition-all cursor-pointer ${
                    frequency === f.id
                      ? 'border-teal-600 bg-teal-600 text-white font-bold shadow-xs'
                      : 'border-line bg-surface text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {frequency === 'specific_days' && (
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">أيام الأسبوع:</span>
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
                          : 'border-line bg-surface text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {frequency === 'every_other_day' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">يبدأ العد من تاريخ البدء: يوم نعم ويوم لا.</p>
            )}
            {frequency === 'as_needed' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">لن يرن منبه لهذا الدواء. سجّل الجرعة يدوياً عند تناولها.</p>
            )}

            {scheduleError && (
              <p className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <Warning3D className="w-6 h-6" />
                <span>{scheduleError}</span>
              </p>
            )}
          </div>
        </div>

        {/* Section 4: Collapsible Advanced Options (Inventory, Dates, Color, Notes) */}
        <div className="border border-line rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(prev => !prev)}
            className="w-full px-4 py-3.5 bg-chip hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center justify-between gap-2 text-start transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-800 dark:text-slate-200">
              <Package className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>خيارات متقدمة (المخزون، مدة العلاج، اللون، الملاحظات)</span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${showAdvanced ? 'rotate-180' : ''}`}
            />
          </button>

          {showAdvanced && (
            <div className="p-4 sm:p-5 space-y-5 bg-surface border-t border-line">
              {/* Treatment Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">تاريخ البدء</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value || toLocalDateStr())}
                    className="w-full px-3 py-2.5 bg-chip border border-line rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">تاريخ النهاية (اختياري)</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2.5 bg-chip border border-line rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    {endDate && (
                      <button
                        type="button"
                        onClick={() => setEndDate('')}
                        className="px-3 rounded-xl border border-line bg-chip text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        مستمر
                      </button>
                    )}
                  </div>
                  {!endDate && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">بدون تاريخ نهاية: علاج مستمر.</p>}
                </div>
              </div>

              {/* Inventory & Safety Limits */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    الكمية الحالية المتوفرة
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={e => setStock(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    حجم العبوة (لإعادة التعبئة)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={packSize}
                    onChange={e => setPackSize(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                            : 'bg-chip text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    تنبيه الشراء عند أقل من:
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={lowStockThreshold}
                    onChange={e => setLowStockThreshold(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    الحد اليومي الآمن ({strengthUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxDailyDose || ''}
                    onChange={e => setMaxDailyDose(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="مثال: 4000"
                    className="w-full px-3.5 py-2.5 bg-chip border border-line rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Color & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    ملاحظات أو توصيات الطبيب
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="مثال: يؤخذ مع كأس ماء كبير، تجنب التعرض للشمس..."
                    className="w-full px-3.5 py-2.5 bg-chip border border-line rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Form Footer: stays cleanly above bottom nav while scrolling */}
        <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-20 -mx-1 px-3 py-3 bg-surface/95 backdrop-blur-md border border-line rounded-2xl shadow-lg flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-3 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-chip rounded-2xl transition-colors cursor-pointer"
          >
            إلغاء
          </button>

          <button
            type="submit"
            className="px-7 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-teal-600/20 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2"
          >
            <Check className="w-5 h-5" />
            <span>{existingMedication ? 'حفظ التعديلات' : 'حفظ الدواء'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

