import React, { useState, useMemo, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Download,
  Award,
  Search,
  Trash2,
  FileSpreadsheet,
  FileText,
  HeartPulse,
  Share2,
} from 'lucide-react';
import type { Medication, DoseLog, DoseStatus, VitalReading } from '../types/medication';
import { toLocalDateStr, daysAgoStr } from '../utils/date';
import { tr, uiLocale, isEnglish } from '../i18n';
import { printDoctorReport, shareDailyFamilySummary } from '../services/doctorReport';
import { Calendar3D, Capsule3D, Chart3D, Clock3D, Funnel3D } from './Icon3D';
import { VitalsTrackerSection } from './VitalsTrackerSection';

export type HistoryMainSection = 'logs' | 'vitals' | 'overview';

interface HistoryTrackerProps {
  medications: Medication[];
  doseLogs: DoseLog[];
  vitals?: VitalReading[];
  initialSection?: HistoryMainSection;
  onDeleteLog: (logId: string) => void;
  onAddVital?: (reading: VitalReading) => void;
  onDeleteVital?: (id: string) => void;
}

export const HistoryTracker: React.FC<HistoryTrackerProps> = ({
  medications,
  doseLogs,
  vitals = [],
  initialSection = 'logs',
  onDeleteLog,
  onAddVital,
  onDeleteVital,
}) => {
  const [mainSection, setMainSection] = useState<HistoryMainSection>(initialSection);
  const [logGroupBy, setLogGroupBy] = useState<'by_date' | 'by_medication'>('by_date');
  const [selectedDate, setSelectedDate] = useState<string>(toLocalDateStr());
  const [selectedMedId, setSelectedMedId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DoseStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    setMainSection(initialSection);
  }, [initialSection]);

  const isSelectedToday = selectedDate === toLocalDateStr();

  const selectedDateLabel = useMemo(() => {
    if (isSelectedToday) return 'اليوم';
    try {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      return dateObj.toLocaleDateString(uiLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
    } catch {
      return selectedDate;
    }
  }, [selectedDate, isSelectedToday]);

  // Filter logs by date
  const logsByDate = useMemo(() => {
    return doseLogs.filter(log => {
      const matchDate = log.scheduledDate === selectedDate;
      const matchStatus = statusFilter === 'all' || log.status === statusFilter;
      const matchSearch = !searchQuery || log.medicationName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDate && matchStatus && matchSearch;
    }).sort((a, b) => (b.takenAt || b.scheduledTime).localeCompare(a.takenAt || a.scheduledTime));
  }, [doseLogs, selectedDate, statusFilter, searchQuery]);

  // Filter logs by medication
  const logsByMedication = useMemo(() => {
    return doseLogs.filter(log => {
      const matchMed = selectedMedId === 'all' || log.medicationId === selectedMedId;
      const matchStatus = statusFilter === 'all' || log.status === statusFilter;
      return matchMed && matchStatus;
    }).sort((a, b) => (b.takenAt || b.scheduledDate).localeCompare(a.takenAt || a.scheduledDate));
  }, [doseLogs, selectedMedId, statusFilter]);

  // Overall Statistics
  const stats = useMemo(() => {
    const total = doseLogs.length;
    const taken = doseLogs.filter(l => l.status === 'taken').length;
    const skipped = doseLogs.filter(l => l.status === 'skipped').length;
    const rate = total > 0 ? Math.round((taken / total) * 100) : 100;

    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const checkDate = daysAgoStr(i);
      const dayLogs = doseLogs.filter(l => l.scheduledDate === checkDate);
      if (dayLogs.length === 0 && i > 0) break;
      const anyMissed = dayLogs.some(l => l.status === 'missed');
      if (!anyMissed && dayLogs.length > 0) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return { total, taken, skipped, rate, streak };
  }, [doseLogs]);

  // Format time display
  const formatTime = (isoOrTime?: string) => {
    if (!isoOrTime) return '-';
    if (isoOrTime.includes('T')) {
      const d = new Date(isoOrTime);
      let h = d.getHours();
      const m = String(d.getMinutes()).padStart(2, '0');
      const suffix = h >= 12 ? 'م' : 'ص';
      if (h === 0) h = 12;
      else if (h > 12) h -= 12;
      return `${String(h).padStart(2, '0')}:${m} ${suffix}`;
    }
    // HH:mm
    const [hStr, mStr] = isoOrTime.split(':');
    let h = parseInt(hStr, 10);
    const suffix = h >= 12 ? 'م' : 'ص';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return `${String(h).padStart(2, '0')}:${mStr} ${suffix}`;
  };

  // Export logs to CSV
  const handleExportCSV = () => {
    if (doseLogs.length === 0) return;
    const headers = tr('اسم الدواء,تاريخ الجرعة,الموعد المجدول,وقت التناول الفعلي,الحالة,الجرعة,ملاحظات') + '\n';
    const rows = doseLogs.map(l => {
      const statusText = tr(l.status === 'taken' ? 'تم التناول' : l.status === 'skipped' ? 'تم التخطي' : 'فائتة');
      const actualTime = l.takenAt ? new Date(l.takenAt).toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' }) : '-';
      const notesClean = tr(l.notes || l.skippedReason || '').replace(/,/g, ' - ');
      return `"${l.medicationName}","${l.scheduledDate}","${l.scheduledTime}","${actualTime}","${statusText}","${l.dosageTaken}","${notesClean}"`;
    }).join('\n');

    const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isEnglish() ? `medication_dose_log_${toLocalDateStr()}.csv` : `سجل_جرعات_الأدوية_${toLocalDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-safe-content">
      {/* Top Header & Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock3D className="w-9 h-9" />
            <span>سجل الجرعات المتناولة</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            سجل دقيق ومختصر لجميع الأدوية التي تم تناولها مع وقت أخذها
          </p>
        </div>

        {/* Main Section Switcher (3 distinct sections) */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl shrink-0 transition-colors overflow-x-auto">
          <button
            type="button"
            onClick={() => setMainSection('logs')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              mainSection === 'logs'
                ? 'bg-white dark:bg-slate-900 text-teal-900 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Clock3D className="w-5 h-5" />
            <span>سجل الجرعات</span>
          </button>

          <button
            type="button"
            onClick={() => setMainSection('vitals')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              mainSection === 'vitals'
                ? 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <HeartPulse className="w-4 h-4 text-rose-500" />
            <span>القياسات الحيوية</span>
          </button>

          <button
            type="button"
            onClick={() => setMainSection('overview')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              mainSection === 'overview'
                ? 'bg-white dark:bg-slate-900 text-teal-900 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Chart3D className="w-5 h-5" />
            <span>الإحصائيات والتقرير</span>
          </button>
        </div>
      </div>

      {/* Sub-toggle for Dose Logs ONLY: Group by Date vs Group by Medication */}
      {mainSection === 'logs' && (
        <div className="flex items-center justify-between gap-3 flex-wrap bg-white dark:bg-slate-900 rounded-2xl px-4 py-2.5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-400">ترتيب السجل:</span>
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setLogGroupBy('by_date')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                logGroupBy === 'by_date'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Calendar3D className="w-4 h-4" />
              <span>حسب التاريخ</span>
            </button>
            <button
              type="button"
              onClick={() => setLogGroupBy('by_medication')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                logGroupBy === 'by_medication'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Capsule3D className="w-4 h-4" />
              <span>حسب الدواء</span>
            </button>
          </div>
        </div>
      )}

      {/* Logs View: BY DATE */}
      {mainSection === 'logs' && logGroupBy === 'by_date' && (
        <div className="space-y-4">
          {/* Simplified Date Header: Date Picker + Today Icon Button + Status Filter */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              {/* Date selection & Today icon */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl">
                  <Calendar3D className="w-6 h-6 shrink-0" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">التاريخ:</span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                    className="bg-transparent text-xs font-mono font-bold text-emerald-900 dark:text-emerald-300 focus:outline-none cursor-pointer"
                  />
                </div>

                {/* زر أيقونة اليوم بجانب التاريخ مباشرة */}
                <button
                  type="button"
                  onClick={() => setSelectedDate(toLocalDateStr())}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    isSelectedToday
                      ? 'bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700'
                  }`}
                  title="الرجوع إلى تاريخ اليوم"
                >
                  <Calendar3D className="w-6 h-6" />
                  <span>اليوم</span>
                </button>

                {/* عرض اسم اليوم في حال اختيار تاريخ آخر */}
                {!isSelectedToday && (
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700">
                    {selectedDateLabel}
                  </span>
                )}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <Funnel3D className="w-5 h-5" />
                {(['all', 'taken', 'skipped'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      statusFilter === f
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {f === 'all' ? 'الكل' : f === 'taken' ? 'تم التناول' : 'المتخطية'}
                  </button>
                ))}
              </div>
            </div>

            {/* Search by medication name */}
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 mt-1.5 start-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الدواء في سجل هذا اليوم..."
                className="w-full ps-9 pe-9 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 -translate-y-1/2 mt-1.5 end-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="مسح البحث"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Clean Single-Line Logs List: Name + Time Taken */}
          {logsByDate.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
              <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
                <Calendar3D className="w-10 h-10" />
              </div>
              <h4 className="font-bold text-slate-700 dark:text-slate-200 text-base mb-1">
                لا توجد سجلات جرعات لهذا اليوم
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                عند تناول أي جرعة من جدول اليوم ستظهر هنا بسطر واحد مرتب.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {logsByDate.map(log => {
                const isTaken = log.status === 'taken';

                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3.5 sm:px-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all gap-3"
                  >
                    {/* الجانب الأيمن: اسم الدواء وتركيز الجرعة */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isTaken ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <Capsule3D className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white text-sm truncate">
                          {log.medicationName}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-mono hidden sm:inline shrink-0">
                          ({log.dosageTaken})
                        </span>
                      </div>
                    </div>

                    {/* الجانب الأيسر: وقت الأخذ الفعلي وشارة الحالة والزر */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      {isTaken ? (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>أُخذت: {formatTime(log.takenAt || log.scheduledTime)}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <XCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>تخطي: {formatTime(log.scheduledTime)}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        className="p-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-lg shadow-xs transition-colors cursor-pointer"
                        title="حذف هذا السطر"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Logs View: BY MEDICATION */}
      {mainSection === 'logs' && logGroupBy === 'by_medication' && (
        <div className="space-y-4">
          {/* Medication Selector Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              اختر الدواء لعرض تاريخ جرعاته:
            </label>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedMedId('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedMedId === 'all'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-750'
                }`}
              >
                جميع الأدوية
              </button>
              {medications.map(med => (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => setSelectedMedId(med.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    selectedMedId === med.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-750'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: med.color || '#059669' }}
                  />
                  <span>{med.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Clean Single-Line Logs List for Selected Medication */}
          {logsByMedication.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
              <p className="text-sm text-slate-500 dark:text-slate-400">لا يوجد سجل تاريخي لهذا الدواء حتى الآن.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logsByMedication.map(log => {
                const isTaken = log.status === 'taken';

                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3.5 sm:px-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all gap-3"
                  >
                    {/* الجانب الأيمن: اسم الدواء والتاريخ */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isTaken 
                            ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400' 
                            : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <Capsule3D className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white text-sm truncate">
                          {log.medicationName}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono shrink-0">
                          • {log.scheduledDate}
                        </span>
                      </div>
                    </div>

                    {/* الجانب الأيسر: وقت الأخذ والشارة */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      {isTaken ? (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>أُخذت: {formatTime(log.takenAt || log.scheduledTime)}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <XCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>تخطي: {formatTime(log.scheduledTime)}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        className="p-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-lg shadow-xs transition-colors cursor-pointer"
                        title="حذف هذا السجل"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Section 2: VITALS TRACKER */}
      {mainSection === 'vitals' && onAddVital && onDeleteVital && (
        <VitalsTrackerSection
          vitals={vitals}
          onAddVital={onAddVital}
          onDeleteVital={onDeleteVital}
        />
      )}

      {/* Section 3: OVERVIEW & EXPORT */}
      {mainSection === 'overview' && (
        <div className="space-y-5">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs text-center transition-colors">
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 rounded-2xl flex items-center justify-center mx-auto mb-2">
                <Chart3D className="w-7 h-7" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">نسبة الالتزام العامة</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white font-sans">{stats.rate}%</p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs text-center transition-colors">
              <div className="w-10 h-10 bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-100 dark:border-teal-800/60 rounded-2xl flex items-center justify-center mx-auto mb-2">
                <Award className="w-5 h-5" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">سلسلة الالتزام (أيام)</p>
              <p className="text-2xl font-black text-teal-600 dark:text-teal-400 font-sans">{stats.streak} يوم</p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs text-center transition-colors">
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 rounded-2xl flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">جرعات تم تناولها</p>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-sans">{stats.taken}</p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs text-center transition-colors">
              <div className="w-10 h-10 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800/60 rounded-2xl flex items-center justify-center mx-auto mb-2">
                <XCircle className="w-5 h-5" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">جرعات تم تخطيها</p>
              <p className="text-2xl font-black text-amber-600 dark:text-amber-400 font-sans">{stats.skipped}</p>
            </div>
          </div>

          {/* Export / Medical Report Card */}
          <div className="bg-white dark:bg-slate-900 border border-teal-200/80 dark:border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs transition-colors">
            <div className="space-y-1 text-center sm:text-right">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center justify-center sm:justify-start gap-2">
                <FileSpreadsheet className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <span>تصدير التقرير للطبيب ومشاركة العائلة</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md">
                تقرير آخر 30 يوماً شاملاً الأدوية والقياسات الحيوية للطبيب (PDF)، أو مشاركة ملخص اليوم عبر واتساب للعائلة بضغطة واحدة.
              </p>
              {shareFeedback && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 pt-1">{shareFeedback}</p>
              )}
            </div>

            <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => printDoctorReport(medications, doseLogs, 30, vitals).catch(() => {})}
                disabled={medications.length === 0 && vitals.length === 0}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-2xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>تقرير PDF للطبيب</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  shareDailyFamilySummary(medications, doseLogs, vitals)
                    .then(res => {
                      setShareFeedback(res === 'copied' ? 'تم نسخ ملخص اليوم بنجاح!' : 'تمت المشاركة بنجاح!');
                      setTimeout(() => setShareFeedback(null), 3000);
                    })
                    .catch(() => {});
                }}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-xs transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة ملخص اليوم للعائلة</span>
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                disabled={doseLogs.length === 0}
                className="flex items-center justify-center gap-2 px-5 py-2.5 border border-line text-chip-fg hover:bg-chip font-bold text-xs rounded-2xl transition-all cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>تحميل الجدول (CSV)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
