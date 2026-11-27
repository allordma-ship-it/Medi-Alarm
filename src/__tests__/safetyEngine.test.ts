import { describe, expect, it } from 'vitest';
import { checkDuplicates, checkOverdose } from '../services/drugInteractions';
import type { Medication } from '../types/medication';

let n = 0;
const med = (over: Partial<Medication>): Medication => ({
  id: `m${n++}`, name: 'X', form: 'tablet', strengthAmount: 500, strengthUnit: 'ملغ', doseCount: 1,
  times: ['08:00'], instructions: 'anytime', frequency: 'daily', startDate: '2026-01-01',
  stock: 30, lowStockThreshold: 5, color: '#000', createdAt: '', ...over,
});
const times = (k: number) => ['06:00', '10:00', '14:00', '18:00', '22:00', '02:00'].slice(0, k);

describe('unit conversion', () => {
  it('mcg is converted (paracetamol 4 g = 4,000,000 mcg)', () => {
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1_000_000, strengthUnit: 'mcg', times: times(4) })])).toHaveLength(0);
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1_000_000, strengthUnit: 'ميكروغرام', times: times(5) })])).toHaveLength(1);
  });
  it('g is converted', () => {
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1, strengthUnit: 'g', times: times(4) })])).toHaveLength(0);
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1, strengthUnit: 'g', times: times(5) })])).toHaveLength(1);
  });
});

describe('boundary values', () => {
  it('exactly at the maximum is not flagged, just above is', () => {
    expect(checkOverdose([med({ name: 'Ibuprofen', strengthAmount: 600, times: times(4) })])).toHaveLength(0); // 2400
    expect(checkOverdose([med({ name: 'Ibuprofen', strengthAmount: 601, times: times(4) })])).toHaveLength(1);
  });
  it('severity high only above 1.5 × the limit', () => {
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1000, times: times(6) })])[0].severity).toBe('moderate'); // 6 g
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1000, doseCount: 2, times: times(4) })])[0].severity).toBe('high'); // 8 g
  });
});

describe('unsupported formulations: no mg-based calculation', () => {
  for (const [form, unit] of [
    ['syrup', 'مل'],
    ['drops', 'مل'],
    ['inhaler', 'بخات'],
    ['injection', 'وحدة دولية (IU)'],
    ['cream', 'غرام'],
  ] as const) {
    it(`${form} in ${unit}`, () => {
      expect(checkOverdose([med({ name: 'Paracetamol', form, strengthAmount: 5000, strengthUnit: unit, times: times(4) })])).toHaveLength(0);
    });
  }
  it('the user\'s own limit still applies in the medication\'s unit', () => {
    expect(checkOverdose([med({ name: 'Salbutamol', form: 'inhaler', strengthAmount: 2, strengthUnit: 'بخات', times: times(4), maxDailyDose: 6 })])).toHaveLength(1);
  });
});

describe('schedules and data quality', () => {
  it('PRN (as needed) has no scheduled total', () => {
    expect(checkOverdose([med({ name: 'Paracetamol', frequency: 'as_needed', strengthAmount: 1000, times: times(6) })])).toHaveLength(0);
  });
  it('missing strength or no times: no calculation', () => {
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 0, times: times(6) })])).toHaveLength(0);
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1000, times: [] })])).toHaveLength(0);
  });
  it('drugs without a fixed maximum are not flagged (warfarin is INR-guided)', () => {
    expect(checkOverdose([med({ name: 'Warfarin', strengthAmount: 15, times: times(1) })])).toHaveLength(0);
  });
  it('metformin uses the EU SmPC maximum of 3 g', () => {
    expect(checkOverdose([med({ name: 'Metformin', strengthAmount: 1000, times: times(3) })])).toHaveLength(0);
    expect(checkOverdose([med({ name: 'Metformin', strengthAmount: 1000, times: times(4) })])).toHaveLength(1);
  });
});

describe('same ingredient in several products', () => {
  it('combined paracetamol above 4 g is flagged although each product is within the limit', () => {
    const w = checkOverdose([
      med({ name: 'Panadol', strengthAmount: 500, doseCount: 2, times: times(3) }), // 3 g
      med({ name: 'Paracetamol ratiopharm', strengthAmount: 500, times: times(3) }), // 1.5 g
    ]);
    expect(w).toHaveLength(1);
    expect(w[0].kind).toBe('combined');
    expect(w[0].totalScheduledDose).toBe(4500);
  });
  it('no combined warning when one product alone is already flagged', () => {
    const w = checkOverdose([
      med({ name: 'Panadol', strengthAmount: 1000, times: times(5) }),
      med({ name: 'Paracetamol', strengthAmount: 500, times: times(1) }),
    ]);
    expect(w.map(x => x.kind)).toEqual(['overdose']);
  });
  it('duplicates are reported (by ingredient and by identical name)', () => {
    expect(checkDuplicates([med({ name: 'Panadol' }), med({ name: 'Paracetamol 500' })])[0].kind).toBe('duplicate');
    expect(checkDuplicates([med({ name: 'Bisoprolol' }), med({ name: ' bisoprolol ' })])).toHaveLength(1);
    expect(checkDuplicates([med({ name: 'Bisoprolol' }), med({ name: 'Ramipril' })])).toHaveLength(0);
  });
});
