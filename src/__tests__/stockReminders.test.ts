import { describe, expect, it } from 'vitest';
import { daysOfSupply, planStockReminders, unitsPerDay } from '../services/stockReminders';
import type { Medication } from '../types/medication';

const med = (over: Partial<Medication>): Medication => ({
  id: 'm', name: 'X', form: 'tablet', strengthAmount: 500, strengthUnit: 'ملغ', doseCount: 1,
  times: ['08:00', '20:00'], instructions: 'anytime', frequency: 'daily', startDate: '2026-01-01',
  stock: 30, lowStockThreshold: 5, color: '#000', createdAt: '', ...over,
});
const now = new Date(2026, 10, 26, 9, 0); // 26 Nov, 09:00

describe('stock reminders', () => {
  it('estimates daily use from the schedule', () => {
    expect(unitsPerDay(med({}))).toBe(2);
    expect(unitsPerDay(med({ frequency: 'every_other_day' }))).toBe(1);
    expect(unitsPerDay(med({ frequency: 'specific_days', daysOfWeek: [1, 4], times: ['08:00'] }))).toBeCloseTo(2 / 7);
    expect(daysOfSupply(med({ frequency: 'as_needed' }))).toBeNull();
  });
  it('first reminder only when 3 days of supply remain', () => {
    const plan = planStockReminders([med({ stock: 30 })], now); // 15 days of supply
    expect(plan[0].at.getTime()).toBe(new Date(2026, 10, 26 + 12, 10).getTime()); // 8 Dec, 10:00
    expect(planStockReminders([med({ stock: 60 })], now)).toHaveLength(0); // 30 days: beyond the horizon
  });
  it('reminds daily at 10:00 once 3 days or fewer remain', () => {
    const plan = planStockReminders([med({ stock: 10 })], now); // 5 days -> from day 2
    expect(plan.length).toBeGreaterThan(0);
    expect(plan[0].at.getHours()).toBe(10);
    expect(plan[0].at.getDate()).toBe(28);
    expect(plan[0].daysLeft).toBe(3);
  });
  it('today 10:00 when already low and it is still morning', () => {
    const plan = planStockReminders([med({ stock: 2 })], now); // 1 day left
    expect(plan[0].at.getDate()).toBe(26);
  });
  it('skips finished treatments', () => {
    expect(planStockReminders([med({ stock: 1, endDate: '2026-11-01' })], now)).toHaveLength(0);
  });
});
