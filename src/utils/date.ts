import type { Medication } from '../types/medication';

/**
 * Returns the LOCAL calendar date as YYYY-MM-DD.
 * (toISOString() returns the UTC date, which is the previous day
 * shortly after midnight in time zones ahead of UTC, e.g. Germany.)
 */
export function toLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local date N days before the given date, as YYYY-MM-DD. */
export function daysAgoStr(days: number, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() - days);
  return toLocalDateStr(d);
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Whether a medication has scheduled (reminder) doses on the given local date.
 * Honors startDate, endDate and the frequency setting.
 * "as_needed" medications have no fixed schedule, so they never trigger alarms.
 */
export function isScheduledOn(med: Medication, dateStr: string): boolean {
  if (med.startDate && dateStr < med.startDate) return false;
  if (med.endDate && dateStr > med.endDate) return false;

  switch (med.frequency) {
    case 'as_needed':
      return false;
    case 'every_other_day': {
      if (!med.startDate) return true;
      const diffDays = Math.round(
        (parseLocalDate(dateStr).getTime() - parseLocalDate(med.startDate).getTime()) / 86400000
      );
      return diffDays % 2 === 0;
    }
    case 'specific_days': {
      if (!med.daysOfWeek || med.daysOfWeek.length === 0) return true;
      return med.daysOfWeek.includes(parseLocalDate(dateStr).getDay());
    }
    case 'daily':
    default:
      return true;
  }
}
