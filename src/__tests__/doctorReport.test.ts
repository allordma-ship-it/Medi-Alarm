import { describe, expect, it } from 'vitest';
import { buildDailyFamilySummaryText, buildDoctorReportHtml, computeAdherence } from '../services/doctorReport';
import type { DoseLog, Medication, VitalReading } from '../types/medication';

const med: Medication = {
  id: 'a', name: 'Warfarin <b>', form: 'tablet', strengthAmount: 5, strengthUnit: 'ملغ', doseCount: 1,
  times: ['08:00', '20:00'], instructions: 'anytime', frequency: 'daily', startDate: '2026-11-24',
  stock: 30, lowStockThreshold: 5, color: '#000', createdAt: '',
};
const log = (date: string, time: string, status: DoseLog['status']): DoseLog => ({
  id: date + time, medicationId: 'a', medicationName: 'Warfarin', scheduledDate: date, scheduledTime: time, status, dosageTaken: '',
});
const now = new Date(2026, 10, 26, 12, 0); // 26 Nov 12:00

describe('doctor report', () => {
  it('counts scheduled / taken / skipped / missed up to now', () => {
    // 24 Nov 2, 25 Nov 2, 26 Nov only 08:00 is due = 5 doses
    const [r] = computeAdherence([med], [log('2026-11-24', '08:00', 'taken'), log('2026-11-24', '20:00', 'skipped'), log('2026-11-26', '08:00', 'taken')], 30, now);
    expect(r).toMatchObject({ scheduled: 5, taken: 2, skipped: 1, missed: 2, adherence: 40 });
  });
  it('overall adherence ignores as-needed medications', () => {
    const prn: Medication = { ...med, id: 'b', name: 'Salbutamol', frequency: 'as_needed', times: [] };
    const logs = [log('2026-11-26', '08:00', 'taken'), { ...log('2026-11-25', '14:00', 'taken'), medicationId: 'b' }];
    const html = buildDoctorReportHtml([med, prn], logs, 30, now);
    expect(html).toContain('<b>20%</b>'); // 1 of 5 scheduled doses
  });
  it('escapes user text in the HTML', () => {
    const html = buildDoctorReportHtml([med], [], 30, now);
    expect(html).toContain('Warfarin &lt;b&gt;');
    expect(html).not.toContain('Warfarin <b>');
  });
  it('includes vital signs in PDF report and daily family summary', () => {
    const vitals: VitalReading[] = [
      { id: 'v1', type: 'blood_pressure', value: 120, secondaryValue: 80, unit: 'mmHg', date: '2026-11-26', recordedAt: '2026-11-26T09:00:00Z' },
    ];
    const html = buildDoctorReportHtml([med], [log('2026-11-26', '08:00', 'taken')], 30, now, vitals);
    expect(html).toContain('120/80 mmHg');
    const summary = buildDailyFamilySummaryText([med], [log('2026-11-26', '08:00', 'taken')], vitals, '2026-11-26');
    expect(summary).toContain('120/80 mmHg');
    expect(summary).toContain('Warfarin');
  });
});
