import React, { useState } from 'react';
import { AlertTriangle, Package, Check, Copy, ShoppingBag, Plus, X } from 'lucide-react';
import type { Medication } from '../types/medication';
import { isEnglish } from '../i18n';

interface SmartLowStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  medication: Medication | null;
  remainingDoses: number;
  onRefill: (medId: string, amount: number) => void;
}

export const SmartLowStockModal: React.FC<SmartLowStockModalProps> = ({
  isOpen,
  onClose,
  medication,
  remainingDoses,
  onRefill,
}) => {
  const [copied, setCopied] = useState(false);
  const [customAmount, setCustomAmount] = useState<string>('30');
  const [refillSuccess, setRefillSuccess] = useState(false);

  if (!isOpen || !medication) return null;

  const doseCount = medication.doseCount || 1;
  const dosesPerDay = medication.times.length || 1;
  const daysLeft = Math.max(0, Math.floor(remainingDoses / dosesPerDay));

  const getDoseText = (count: number) => {
    if (count <= 0) return 'نفد المخزون تماماً (0 جرعة)';
    if (count === 1) return 'جرعة واحدة فقط';
    if (count === 2) return 'جرعتان فقط';
    return `${count} جرعات`;
  };

  const handleCopyOrderText = () => {
    const text = isEnglish()
      ? `Hello, I would like to order a new pack of:
- Name: ${medication.name} ${medication.genericName ? `(${medication.genericName})` : ''}
- Strength: ${medication.strengthAmount} ${medication.strengthUnit}
- Quantity: one full pack (or 30 units)`
      : `السلام عليكم، أود طلب عبوة جديدة من دواء:
- الاسم: ${medication.name} ${medication.genericName ? `(${medication.genericName})` : ''}
- العيار: ${medication.strengthAmount} ${medication.strengthUnit}
- الكمية المطلوبة: عبوة كاملة (أو ما يعادل 30 وحدة)`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleApplyRefill = (amount: number) => {
    onRefill(medication.id, amount);
    setRefillSuccess(true);
    setTimeout(() => {
      setRefillSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-amber-300 dark:border-amber-700/60 relative overflow-hidden text-right transition-colors"
        dir="rtl"
      >
        {/* Accent top stripe */}
        <div className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-600" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="flex items-start gap-4 mb-5 pt-2">
          <div className="w-13 h-13 rounded-2xl bg-amber-500/10 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-inner">
            <AlertTriangle className="w-7 h-7 animate-bounce" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 mb-1">
              <span>تذكير ذكي بالمخزون</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              اقتراب نفاد دواء {medication.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تبقى أقل من 3 جرعات في المخزون. احرص على طلب عبوة جديدة لتجنب انقطاع العلاج.
            </p>
          </div>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 mb-5">
          <div className="text-center">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">الجرعات المتبقية</span>
            <span className="font-mono font-black text-sm sm:text-base text-rose-600 dark:text-rose-400">
              {getDoseText(remainingDoses)}
            </span>
          </div>

          <div className="text-center border-r border-l border-slate-200 dark:border-slate-700 px-1">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">الوحدات الحالية</span>
            <span className="font-mono font-black text-sm sm:text-base text-slate-900 dark:text-white">
              {medication.stock} {medication.strengthUnit === 'ml' ? 'مل' : 'قرص'}
            </span>
          </div>

          <div className="text-center">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">الأيام التقديرية</span>
            <span className="font-mono font-black text-sm sm:text-base text-amber-600 dark:text-amber-400">
              {daysLeft <= 0 ? 'أقل من يوم' : `حوالي ${daysLeft} يوم`}
            </span>
          </div>
        </div>

        {/* Success Feedback on Refill */}
        {refillSuccess && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>تم تحديث المخزون بنجاح وجرى تجديد العبوة!</span>
          </div>
        )}

        {/* Section 1: Quick Pharmacy Reorder Actions */}
        <div className="space-y-2.5 mb-5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>طلب عبوة جديدة من الصيدلية:</span>
          </label>

          <div className="flex flex-col sm:flex-row items-center gap-2">
            <button
              type="button"
              onClick={handleCopyOrderText}
              className="w-full sm:flex-1 py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-600">تم نسخ نص الطلب للمشاركة!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-500" />
                  <span>نسخ رسالة الطلب (لواتساب أو رسالة)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Section 2: Quick Refill if the package is already received */}
        <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>هل وصلتك عبوة جديدة؟ أضفها للمخزون الآن:</span>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleApplyRefill(30)}
              className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800 flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+30 (عبوة كاملة)</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyRefill(20)}
              className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800 flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+20 وحدة</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyRefill(10)}
              className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800 flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+10 وحدات</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              min="1"
              value={customAmount}
              onChange={e => setCustomAmount(e.target.value)}
              placeholder="كمية مخصصة"
              className="w-28 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-center font-mono font-bold text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                const val = parseInt(customAmount, 10);
                if (val > 0) handleApplyRefill(val);
              }}
              className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              إضافة الكمية المخصصة
            </button>
          </div>
        </div>

        {/* Footer Dismiss Button */}
        <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            تذكيرني لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
};
