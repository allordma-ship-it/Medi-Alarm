import { Capacitor } from '@capacitor/core';
import type { DoseLog, Medication, VitalReading, VitalType } from '../types/medication';
import { DoseAlarm } from '../plugins/doseAlarm';
import { daysAgoStr, isScheduledOn, toLocalDateStr } from '../utils/date';
import { isEnglish, tr, uiLocale } from '../i18n';

const VITAL_LABELS: Record<VitalType, string> = {
  blood_pressure: 'ضغط الدم',
  blood_sugar: 'سكر الدم',
  weight: 'الوزن',
  heart_rate: 'نبض القلب',
  oxygen: 'أكسجين الدم (SpO2)',
};

function formatVital(v: VitalReading): string {
  return v.type === 'blood_pressure' && v.secondaryValue !== undefined
    ? `${v.value}/${v.secondaryValue} ${v.unit}`
    : `${v.value} ${v.unit}`;
}

/**
 * Adherence report for the doctor, as a self-contained printable HTML page
 * (Android print dialog → "Save as PDF", or the browser print dialog).
 */

export interface MedAdherence {
  medication: Medication;
  scheduled: number;
  taken: number;
  skipped: number;
  missed: number;
  /** % of scheduled doses taken (null when nothing was scheduled) */
  adherence: number | null;
}

/** Counts per medication for the last `days` days up to now (pure, for tests). */
export function computeAdherence(medications: Medication[], logs: DoseLog[], days: number, now: Date): MedAdherence[] {
  const today = toLocalDateStr(now);
  const nowHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const from = daysAgoStr(days - 1, now);

  return medications.map(med => {
    let scheduled = 0;
    let taken = 0;
    let skipped = 0;
    for (let d = days - 1; d >= 0; d--) {
      const date = daysAgoStr(d, now);
      if (!isScheduledOn(med, date)) continue;
      for (const time of med.times) {
        if (date === today && time > nowHHmm) continue; // not due yet
        scheduled++;
        const log = logs.find(l => l.medicationId === med.id && l.scheduledDate === date && l.scheduledTime === time);
        if (log?.status === 'taken') taken++;
        else if (log?.status === 'skipped') skipped++;
      }
    }
    // As-needed medications: count what was taken in the period
    if (med.frequency === 'as_needed') {
      taken = logs.filter(l => l.medicationId === med.id && l.status === 'taken' && l.scheduledDate >= from).length;
    }
    const missed = Math.max(0, scheduled - taken - skipped);
    return {
      medication: med,
      scheduled,
      taken,
      skipped,
      missed,
      adherence: scheduled > 0 ? Math.round((taken / scheduled) * 100) : null,
    };
  });
}

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function buildDoctorReportHtml(
  medications: Medication[],
  logs: DoseLog[],
  days = 30,
  now = new Date(),
  vitals: VitalReading[] = []
): string {
  const rtl = !isEnglish();
  const from = daysAgoStr(days - 1, now);
  const fmtDate = (ymd: string) => {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const rows = computeAdherence(medications, logs, days, now);
  const periodLogs = logs
    .filter(l => l.scheduledDate >= from)
    .sort((a, b) => (b.scheduledDate + b.scheduledTime).localeCompare(a.scheduledDate + a.scheduledTime));
  const periodVitals = vitals
    .filter(v => v.date >= from)
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  const status = (l: DoseLog) => tr(l.status === 'taken' ? 'تم التناول' : l.status === 'skipped' ? 'تم التخطي' : 'فائتة');
  // Overall adherence: scheduled medications only ("as needed" has no target)
  const totals = rows
    .filter(r => r.medication.frequency !== 'as_needed')
    .reduce((t, r) => ({ s: t.s + r.scheduled, k: t.k + r.taken }), { s: 0, k: 0 });
  const overall = totals.s ? Math.round((totals.k / totals.s) * 100) : null;
  const freq = (m: Medication) =>
    tr(m.frequency === 'as_needed' ? 'عند الحاجة' : m.frequency === 'every_other_day' ? 'يوم بعد يوم' : m.frequency === 'specific_days' ? 'أيام محددة' : 'يومياً');

  return `<!doctype html>
<html lang="${rtl ? 'ar' : 'en'}" dir="${rtl ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tr('تقرير الالتزام الدوائي'))}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: 'Cairo', 'Noto Naskh Arabic', 'Segoe UI', Roboto, Arial, sans-serif; color: #0F172A; font-size: 11pt; line-height: 1.5; font-variant-numeric: tabular-nums; }
  h1 { font-size: 18pt; margin: 0 0 2mm; color: #1565C0; }
  .meta { color: #475569; font-size: 10pt; margin-bottom: 6mm; }
  .kpi { display: inline-block; border: 1px solid #CBD5E1; border-radius: 6px; padding: 2mm 4mm; margin-inline-end: 3mm; margin-bottom: 4mm; }
  .kpi b { font-size: 14pt; display: block; }
  h2 { font-size: 13pt; margin: 6mm 0 2mm; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; }
  th, td { border: 1px solid #CBD5E1; padding: 1.5mm 2mm; text-align: start; vertical-align: top; }
  th { background: #F1F5F9; }
  td.n { text-align: center; }
  .low { color: #B91C1C; font-weight: bold; }
  .foot { margin-top: 8mm; color: #64748B; font-size: 9pt; }
</style>
</head>
<body>
  <h1>${esc(tr('تقرير الالتزام الدوائي'))}</h1>
  <div class="meta">${esc(tr('الفترة'))}: ${esc(fmtDate(from))} – ${esc(fmtDate(toLocalDateStr(now)))} · ${esc(tr('أُنشئ في'))} ${esc(now.toLocaleString(uiLocale()))}</div>

  <div class="kpi">${esc(tr('الالتزام العام'))}<b>${overall === null ? '–' : overall + '%'}</b></div>
  <div class="kpi">${esc(tr('جرعات مجدولة'))}<b>${totals.s}</b></div>
  <div class="kpi">${esc(tr('جرعات تم تناولها'))}<b>${totals.k}</b></div>

  <h2>${esc(tr('الأدوية'))}</h2>
  <table>
    <tr>
      <th>${esc(tr('الدواء'))}</th><th>${esc(tr('الجرعة'))}</th><th>${esc(tr('المواعيد'))}</th>
      <th>${esc(tr('مجدولة'))}</th><th>${esc(tr('تم التناول'))}</th><th>${esc(tr('تم التخطي'))}</th><th>${esc(tr('فائتة'))}</th><th>${esc(tr('الالتزام'))}</th>
    </tr>
    ${rows
      .map(
        r => `<tr>
      <td><b>${esc(r.medication.name)}</b>${r.medication.genericName ? `<br><small>${esc(r.medication.genericName)}</small>` : ''}</td>
      <td>${esc(r.medication.doseCount)} × ${esc(r.medication.strengthAmount)} ${esc(tr(r.medication.strengthUnit))}</td>
      <td>${esc(freq(r.medication))}${r.medication.frequency === 'as_needed' ? '' : `<br>${esc(r.medication.times.join(' · '))}`}</td>
      <td class="n">${r.medication.frequency === 'as_needed' ? '–' : r.scheduled}</td>
      <td class="n">${r.taken}</td>
      <td class="n">${r.medication.frequency === 'as_needed' ? '–' : r.skipped}</td>
      <td class="n${r.missed > 0 ? ' low' : ''}">${r.medication.frequency === 'as_needed' ? '–' : r.missed}</td>
      <td class="n${r.adherence !== null && r.adherence < 80 ? ' low' : ''}">${r.adherence === null ? '–' : r.adherence + '%'}</td>
    </tr>`
      )
      .join('')}
  </table>

  ${
    periodVitals.length > 0
      ? `<h2>${esc(tr('القياسات الحيوية'))}</h2>
  <table>
    <tr><th>${esc(tr('التاريخ'))}</th><th>${esc(tr('القياس'))}</th><th>${esc(tr('القيمة'))}</th><th>${esc(tr('ملاحظات'))}</th></tr>
    ${periodVitals
      .map(
        v => `<tr><td>${esc(fmtDate(v.date))}</td><td>${esc(tr(VITAL_LABELS[v.type]))}</td><td><b>${esc(formatVital(v))}</b></td><td>${esc(v.notes || '')}</td></tr>`
      )
      .join('')}
  </table>`
      : ''
  }

  <h2>${esc(tr('سجل الجرعات'))}</h2>
  ${
    periodLogs.length === 0
      ? `<p>${esc(tr('لا توجد سجلات في هذه الفترة.'))}</p>`
      : `<table>
    <tr><th>${esc(tr('التاريخ'))}</th><th>${esc(tr('الموعد'))}</th><th>${esc(tr('الدواء'))}</th><th>${esc(tr('الحالة'))}</th><th>${esc(tr('وقت التناول'))}</th><th>${esc(tr('ملاحظات'))}</th></tr>
    ${periodLogs
      .map(
        l => `<tr><td>${esc(fmtDate(l.scheduledDate))}</td><td>${esc(l.scheduledTime)}</td><td>${esc(l.medicationName)}</td><td>${esc(status(l))}</td><td>${
          l.takenAt ? esc(new Date(l.takenAt).toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' })) : '–'
        }</td><td>${esc(tr(l.skippedReason || l.notes || ''))}</td></tr>`
      )
      .join('')}
  </table>`
  }

  <p class="foot">${esc(tr('أُنشئ هذا التقرير بواسطة تطبيق منبه الأدوية من البيانات التي سجّلها المريض.'))}</p>
</body>
</html>`;
}

/** Opens the print dialog for the report: Android → print / "Save as PDF"; browser → print window. */
export async function printDoctorReport(
  medications: Medication[],
  logs: DoseLog[],
  days = 30,
  vitals: VitalReading[] = []
): Promise<void> {
  const html = buildDoctorReportHtml(medications, logs, days, new Date(), vitals);
  const jobName = `medication-report-${toLocalDateStr()}`;
  if (Capacitor.isNativePlatform()) {
    await DoseAlarm.printHtml({ html, jobName });
    return;
  }
  const w = window.open('', '_blank');
  if (!w) throw new Error('POPUP_BLOCKED');
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => w.print(), 600);
}

/** Builds a concise, human-readable daily summary for sharing with family via WhatsApp/Messages. */
export function buildDailyFamilySummaryText(
  medications: Medication[],
  logs: DoseLog[],
  vitals: VitalReading[] = [],
  dateStr = toLocalDateStr()
): string {
  const scheduled = medications.reduce((sum, m) => (isScheduledOn(m, dateStr) ? sum + m.times.length : sum), 0);
  const todayLogs = logs.filter(l => l.scheduledDate === dateStr);
  const taken = todayLogs.filter(l => l.status === 'taken');
  const skipped = todayLogs.filter(l => l.status === 'skipped');
  const todayVitals = vitals.filter(v => v.date === dateStr);

  const lines: string[] = [
    `💊 ملخص الأدوية اليومي (${dateStr})`,
    `✅ تم تناول: ${taken.length} من ${scheduled} جرعة مجدولة`,
  ];

  if (skipped.length > 0) {
    lines.push(`⏭️ تم تخطي: ${skipped.length} جرعة`);
  }

  if (taken.length > 0) {
    lines.push('', 'الأدوية التي تم تناولها:');
    for (const l of taken) {
      lines.push(`• ${l.medicationName} (${l.scheduledTime})`);
    }
  }

  if (todayVitals.length > 0) {
    lines.push('', '❤️ القياسات الحيوية اليوم:');
    for (const v of todayVitals) {
      lines.push(`• ${VITAL_LABELS[v.type]}: ${formatVital(v)}${v.notes ? ` (${v.notes})` : ''}`);
    }
  }

  return lines.join('\n');
}

/** Shares the daily family summary via Android native Share sheet or Web Share / clipboard. */
export async function shareDailyFamilySummary(
  medications: Medication[],
  logs: DoseLog[],
  vitals: VitalReading[] = []
): Promise<'shared' | 'copied'> {
  const text = buildDailyFamilySummaryText(medications, logs, vitals);
  if (Capacitor.isNativePlatform()) {
    const { Share } = await import('@capacitor/share');
    await Share.share({
      title: 'ملخص الأدوية اليومي',
      text,
    });
    return 'shared';
  }
  if (typeof navigator !== 'undefined' && navigator.share) {
    await navigator.share({ title: 'ملخص الأدوية اليومي', text });
    return 'shared';
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return 'copied';
  }
  return 'copied';
}
