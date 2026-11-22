import { describe, expect, it } from 'vitest';
import { daysAgoStr, isScheduledOn, toLocalDateStr } from '../utils/date';
import type { Medication } from '../types/medication';

const med = (over: Partial<Medication> = {}): Medication => ({
  id: 'm', name: 'X', form: 'tablet', strengthAmount: 500, strengthUnit: 'ملغ', doseCount: 1,
  times: ['08:00'], instructions: 'anytime', frequency: 'daily', startDate: '2026-01-01',
  stock: 30, lowStockThreshold: 5, color: '#000', createdAt: '', ...over,
});

describe('local dates', () => {
  it('uses the local calendar day, not UTC', () => {
    // 00:30 local time is still "today" locally
    expect(toLocalDateStr(new Date(2026, 10, 22, 0, 30))).toBe('2026-11-22');
  });
  it('steps across month ends', () => {
    expect(daysAgoStr(1, new Date(2026, 11, 1))).toBe('2026-11-30');
    expect(daysAgoStr(-1, new Date(2026, 11, 31))).toBe('2027-01-01');
  });
});

describe('isScheduledOn', () => {
  it('respects start and end dates', () => {
    const m = med({ startDate: '2026-11-10', endDate: '2026-11-20' });
    expect(isScheduledOn(m, '2026-11-09')).toBe(false);
    expect(isScheduledOn(m, '2026-11-15')).toBe(true);
    expect(isScheduledOn(m, '2026-11-21')).toBe(false);
  });
  it('every other day counts from the start date', () => {
    const m = med({ frequency: 'every_other_day', startDate: '2026-11-01' });
    expect(isScheduledOn(m, '2026-11-01')).toBe(true);
    expect(isScheduledOn(m, '2026-11-02')).toBe(false);
    expect(isScheduledOn(m, '2026-11-03')).toBe(true);
  });
  it('specific days of the week', () => {
    const m = med({ frequency: 'specific_days', daysOfWeek: [1] }); // Monday
    expect(isScheduledOn(m, '2026-11-23')).toBe(true); // Monday
    expect(isScheduledOn(m, '2026-11-22')).toBe(false); // Sunday
  });
  it('as needed never triggers reminders', () => {
    expect(isScheduledOn(med({ frequency: 'as_needed' }), '2026-11-22')).toBe(false);
  });
});
