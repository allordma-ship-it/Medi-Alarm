import React, { useState } from 'react';
import { 
  Pill, 
  Clock, 
  Edit3, 
  Trash2, 
  Package, 
  Plus, 
  Search, 
  AlertCircle, 
  Check, 
  Utensils,
  AlertTriangle 
} from 'lucide-react';
import type { Medication } from '../types/medication';
import { Capsule3D, Warning3D } from './Icon3D';

interface MedicationListProps {
  medications: Medication[];
  onEditMedication: (med: Medication) => void;
  onDeleteMedication: (medId: string) => void;
  onRefillStock: (medId: string, amount: number) => void;
  onOpenAddPage: () => void;
}

export const MedicationList: React.FC<MedicationListProps> = ({
  medications,
  onEditMedication,
  onDeleteMedication,
  onRefillStock,
  onOpenAddPage,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'low_stock'>('all');
  const [refillMedId, setRefillMedId] = useState<string | null>(null);
  const [refillAmount, setRefillAmount] = useState<number>(30);

  const lowDosesCount = medications.filter(m => {
    const doseCount = m.doseCount || 1;
    return Math.floor(m.stock / doseCount) < 3;
  }).length;

  const searchedMeds = medications.filter(m =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.genericName && m.genericName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredMeds = searchedMeds.filter(m => {
    if (filterType === 'low_stock') {
      const doseCount = m.doseCount || 1;
      return Math.floor(m.stock / doseCount) < 3;
    }
    return true;
  });

  const handleConfirmRefill = (medId: string) => {
    onRefillStock(medId, Number(refillAmount) || 30);
    setRefillMedId(null);
  };

  const getFormIcon = (form: string) => {
    switch (form) {
      case 'tablet':
        return '⚪';
      case 'capsule':
        return '💊';
      case 'syrup':
        return '🧪';
      case 'drops':
        return '💧';
      case 'injection':
        return '💉';
      case 'inhaler':
        return '🫁';
      case 'cream':
        return '🧴';
      default:
        return '🩺';
    }
  };

  const getFoodInstructionLabel = (inst: string) => {
    switch (inst) {
      case 'after_meal': return 'بعد الأكل';
      case 'before_meal': return 'قبل الأكل';
      case 'with_meal': return 'مع الوجبة';
      case 'empty_stomach': return 'على معدة فارغة';
      default: return 'في أي وقت';
    }
  };

  return (
    <div className="space-y-6 pb-safe-content">
      {/* Header and Search */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Capsule3D className="w-9 h-9" />
            <span>خزانة الأدوية ({medications.length} دواء مسجل)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            إدارة الوصفات والجرعات، وتتبع مخزون الأقراص والتنبيه عند اقتراب نفادها
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="ابحث عن دواء..."
              className="w-full pr-10 pl-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <button
            type="button"
            onClick={onOpenAddPage}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-600/20 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة دواء جديد</span>
          </button>
        </div>
      </div>

      {/* Smart Filter Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setFilterType('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            filterType === 'all'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          جميع الأدوية ({medications.length})
        </button>

        <button
          type="button"
          onClick={() => setFilterType('low_stock')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            filterType === 'low_stock'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40'
          }`}
        >
          <Warning3D className="w-5 h-5" />
          <span>تذكير ذكي: أدوية قاربت على النفاد (&lt; 3 جرعات)</span>
          {lowDosesCount > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                filterType === 'low_stock'
                  ? 'bg-white text-rose-700'
                  : 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300'
              }`}
            >
              {lowDosesCount}
            </span>
          )}
        </button>
      </div>

      {/* Medications Grid */}
      {filteredMeds.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <Capsule3D className="w-12 h-12" />
          </div>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 text-base mb-1">لم يتم العثور على أدوية مطابقة</h3>
          {/* The single "add" button is in the header above */}
          <p className="text-xs text-slate-500 dark:text-slate-400">جرب البحث بكلمة أخرى أو أضف دواءً جديداً من الزر أعلاه.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredMeds.map(med => {
            const doseCount = med.doseCount || 1;
            const remainingDoses = Math.floor(med.stock / doseCount);
            const isCriticalLow = remainingDoses < 3;
            const isLowStock = med.stock <= med.lowStockThreshold || isCriticalLow;

            return (
              <div
                key={med.id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between relative overflow-hidden"
              >
                {/* Visual strip indicator */}
                <div
                  className="absolute top-0 right-0 left-0 h-1"
                  style={{ backgroundColor: med.color || '#0d9488' }}
                />

                <div className="space-y-2.5">
                  {/* Top Bar: Icon, Name, Strength & Action buttons */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl p-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-100 dark:border-slate-800 shrink-0">
                        {getFormIcon(med.form)}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base leading-snug truncate">
                          {med.name}
                        </h4>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          {med.strengthAmount} {med.strengthUnit}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditMedication(med)}
                        className="p-1.5 text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                        title="تعديل الدواء"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMedication(med.id)}
                        className="p-1.5 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-200/80 dark:border-red-900/60 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
                        title="حذف الدواء"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Smart Reminder Pill for Low Stock (< 3 doses) */}
                  {isCriticalLow && (
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Warning3D className="w-5 h-5 shrink-0" />
                        <span className="font-bold truncate text-[11px]">
                          تذكير ذكي: متبقي {remainingDoses <= 0 ? '0 جرعة (نفد المخزون)' : remainingDoses === 1 ? 'جرعة واحدة فقط' : 'جرعتان فقط'} — اطلب عبوة جديدة!
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Compact Info Row: Stock and Times count */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                      {med.times.length} مواعيد باليوم
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                          isCriticalLow
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-900/60'
                            : isLowStock
                            ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Package className="w-3 h-3 text-slate-400" />
                        <span>{med.stock} وحدة ({remainingDoses} {remainingDoses === 1 ? 'جرعة' : 'جرعات'})</span>
                      </span>

                      {/* One-tap full pack refill + custom refill trigger */}
                      {refillMedId !== med.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => onRefillStock(med.id, med.packSize || 30)}
                            className="px-2 py-0.5 text-[11px] font-bold rounded-lg border bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-emerald-200/80 dark:border-emerald-800/60 transition-colors cursor-pointer"
                            title={`إضافة عبوة كاملة (${med.packSize || 30} وحدة)`}
                          >
                            + عبوة ({med.packSize || 30})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRefillAmount(med.packSize || 30);
                              setRefillMedId(med.id);
                            }}
                            className={`px-2 py-0.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                              isCriticalLow
                                ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-2xs'
                                : 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 border-teal-200/80 dark:border-teal-800/60'
                            }`}
                            title="تعبئة كمية مخصصة"
                          >
                            {isCriticalLow ? 'تعبئة' : 'مخصّص'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Refill Quick Form when active */}
                {refillMedId === med.id && (
                  <div className="mt-2.5 pt-2 border-t border-teal-200 dark:border-teal-800/60 flex items-center justify-between gap-2 animate-in fade-in duration-150">
                    <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 shrink-0">
                      إضافة:
                    </span>
                    <input
                      type="number"
                      min="1"
                      value={refillAmount}
                      onChange={e => setRefillAmount(Number(e.target.value))}
                      className="w-16 px-2 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white"
                      placeholder="الكمية"
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirmRefill(med.id)}
                      className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      تأكيد
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefillMedId(null)}
                      className="px-1.5 py-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
