import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Clock, 
  Pill, 
  AlertTriangle, 
  Sparkles, 
  HelpCircle,
  Package
} from 'lucide-react';
import type { Medication, MedicationForm, FoodInstruction, FrequencyType } from '../types/medication';
import { identifyDrugKey, testPairInteraction } from '../services/drugInteractions';
import { toLocalDateStr } from '../utils/date';

interface AddEditMedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (medication: Medication) => void;
  existingMedication?: Medication | null;
  currentMedications: Medication[];
}

const MED_FORMS: Array<{ id: MedicationForm; label: string; icon: string }> = [
  { id: 'tablet', label: 'قرص / حبة', icon: '💊' },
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

export const AddEditMedicationModal: React.FC<AddEditMedicationModalProps> = ({
  isOpen,
  onClose,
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
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [newTimeInput, setNewTimeInput] = useState('14:00');
  const [stock, setStock] = useState<number>(30);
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
      setFrequency(existingMedication.frequency);
      setTimes(existingMedication.times || ['08:00']);
      setStock(existingMedication.stock);
      setLowStockThreshold(existingMedication.lowStockThreshold);
      setColor(existingMedication.color || PRESET_COLORS[0]);
      setNotes(existingMedication.notes || '');
      setMaxDailyDose(existingMedication.maxDailyDose);
    } else {
      // Reset defaults
      setName('');
      setGenericName('');
      setForm('tablet');
      setStrengthAmount(500);
      setStrengthUnit('ملغ');
      setDoseCount(1);
      setInstructions('after_meal');
      setFrequency('daily');
      setTimes(['08:00', '20:00']);
      setStock(30);
      setLowStockThreshold(5);
      setColor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
      setNotes('');
      setMaxDailyDose(undefined);
    }
  }, [existingMedication, isOpen]);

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

  if (!isOpen) return null;

  const handleAddTime = () => {
    if (!newTimeInput) return;
    if (times.includes(newTimeInput)) return;
    const updated = [...times, newTimeInput].sort();
    setTimes(updated);
  };

  const handleRemoveTime = (timeToRemove: string) => {
    if (times.length <= 1) return;
    setTimes(times.filter(t => t !== timeToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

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
      startDate: existingMedication?.startDate || toLocalDateStr(),
      stock: Number(stock) || 0,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      color,
      notes: notes.trim() || undefined,
      maxDailyDose: maxDailyDose ? Number(maxDailyDose) : undefined,
      createdAt: existingMedication?.createdAt || new Date().toISOString(),
    };

    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-teal-600 to-emerald-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl border border-white/20">
              <Pill className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">
                {existingMedication ? 'تعديل بيانات الدواء' : 'إضافة دواء جديد'}
              </h3>
              <p className="text-teal-100 text-xs mt-0.5">
                اضبط مواعيد الجرعات والمخزون والتنبيهات بدقة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Live warning banner if interaction detected */}
          {liveWarnings.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-800 text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>تنبيه تداخل دوائي تم رصده فوراً:</span>
              </div>
              {liveWarnings.map((w, idx) => (
                <p key={idx} className="leading-relaxed pr-6">{w}</p>
              ))}
            </div>
          )}

          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                اسم الدواء التجاري <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="مثال: بنادول إكسترا، جلوكوفاج، كونكور..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                المادة الفعالة / الاسم العلمي (اختياري لفحص التفاعلات)
              </label>
              <input
                type="text"
                value={genericName}
                onChange={e => setGenericName(e.target.value)}
                placeholder="مثال: Paracetamol, Metformin, Bisoprolol..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all font-sans"
              />
            </div>
          </div>

          {/* Form Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              شكل الدواء
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MED_FORMS.map(item => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setForm(item.id)}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    form === item.id
                      ? 'border-teal-500 bg-teal-50 text-teal-800 font-bold shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Strength and Dose Count */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                تركيز الجرعة (الكمية)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={strengthAmount}
                onChange={e => setStrengthAmount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                وحدة القياس
              </label>
              <select
                value={strengthUnit}
                onChange={e => setStrengthUnit(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white cursor-pointer"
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
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white font-mono"
              />
            </div>
          </div>

          {/* Food Instructions */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              تعليمات تناول الدواء مع الوجبات
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FOOD_INSTRUCTIONS.map(ins => (
                <button
                  type="button"
                  key={ins.id}
                  onClick={() => setInstructions(ins.id)}
                  className={`p-2.5 rounded-xl border text-xs font-medium transition-all text-center cursor-pointer ${
                    instructions === ins.id
                      ? 'border-teal-500 bg-teal-50 text-teal-800 font-bold shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {ins.label}
                </button>
              ))}
            </div>
          </div>

          {/* Schedule Times */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-teal-600" />
                <span>مواعيد الجرعات اليومية ({times.length} مرات في اليوم)</span>
              </label>
              <span className="text-[11px] text-slate-500">نظام 24 ساعة</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {times.map(t => (
                <div
                  key={t}
                  className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-teal-200 text-teal-800 font-mono text-sm shadow-xs"
                >
                  <span>{t}</span>
                  {times.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTime(t)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                      title="حذف هذا الموعد"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="time"
                value={newTimeInput}
                onChange={e => setNewTimeInput(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={handleAddTime}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة موعد</span>
              </button>
            </div>
          </div>

          {/* Inventory / Stock */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-teal-600" />
              <label className="text-xs font-bold text-slate-800">
                مخزون الدواء المتبقي والتنبيهات
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  الكمية الحالية المتوفرة (أقراص / عبوات)
                </label>
                <input
                  type="number"
                  min="0"
                  value={stock}
                  onChange={e => setStock(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  تنبيه إعادة الشراء عندما يتبقى أقل من:
                </label>
                <input
                  type="number"
                  min="1"
                  value={lowStockThreshold}
                  onChange={e => setLowStockThreshold(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Color & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                لون التمييز
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {PRESET_COLORS.map(c => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                      color === c ? 'scale-125 ring-2 ring-offset-2 ring-slate-400' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الحد الأقصى اليومي المسموح به (اختياري بـ {strengthUnit})
              </label>
              <input
                type="number"
                min="0"
                value={maxDailyDose || ''}
                onChange={e => setMaxDailyDose(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="مثال: 4000 للباراسيتامول"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ملاحظات أو توصيات الطبيب
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="مثال: يؤخذ مع كأس ماء كبير، تجنب التعرض المباشر للشمس..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold rounded-xl shadow-md shadow-teal-600/20 transition-all cursor-pointer hover:shadow-lg active:scale-[0.98]"
            >
              {existingMedication ? 'حفظ التعديلات' : 'إضافة الدواء الآن'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
