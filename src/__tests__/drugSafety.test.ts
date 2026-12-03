import { describe, expect, it } from 'vitest';
import { checkInteractions, checkOverdose, identifyDrugKey } from '../services/drugInteractions';
import type { Medication } from '../types/medication';

const med = (over: Partial<Medication>): Medication => ({
  id: Math.random().toString(36), name: 'X', form: 'tablet', strengthAmount: 500, strengthUnit: 'ملغ',
  doseCount: 1, times: ['08:00'], instructions: 'anytime', frequency: 'daily', startDate: '2026-01-01',
  stock: 30, lowStockThreshold: 5, color: '#000', createdAt: '', ...over,
});

describe('overdose check', () => {
  it('flags paracetamol above 4 g/day in mg', () => {
    const w = checkOverdose([med({ name: 'Panadol', strengthAmount: 1000, doseCount: 2, times: ['08:00', '14:00', '20:00'] })]);
    expect(w).toHaveLength(1);
  });
  it('accepts paracetamol at 3 g/day', () => {
    expect(checkOverdose([med({ name: 'Panadol', strengthAmount: 1000, times: ['08:00', '14:00', '20:00'] })])).toHaveLength(0);
  });
  it('converts grams before comparing', () => {
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1, strengthUnit: 'غرام', doseCount: 2, times: ['08:00', '14:00', '20:00'] })])).toHaveLength(1);
    expect(checkOverdose([med({ name: 'Paracetamol', strengthAmount: 1, strengthUnit: 'غرام', times: ['08:00', '20:00'] })])).toHaveLength(0);
  });
  it('does not compare mg limits with ml (syrup) amounts', () => {
    expect(checkOverdose([med({ name: 'Panadol', form: 'syrup', strengthAmount: 10, strengthUnit: 'مل', doseCount: 1, times: ['08:00'] })])).toHaveLength(0);
    expect(checkOverdose([med({ name: 'Panadol', form: 'syrup', strengthAmount: 5000, strengthUnit: 'مل', times: ['08:00'] })])).toHaveLength(0);
  });
  it('uses the user limit in the medication unit', () => {
    expect(checkOverdose([med({ name: 'Custom', form: 'syrup', strengthAmount: 10, strengthUnit: 'مل', times: ['08:00', '20:00'], maxDailyDose: 15 })])).toHaveLength(1);
  });
});

describe('drug identification', () => {
  it('no longer guesses a drug from vague words', () => {
    expect(identifyDrugKey('دواء ضغط')).toBeNull();
    expect(identifyDrugKey('مضاد اكتئاب')).toBeNull();
  });
  it('still recognises brand and generic names', () => {
    expect(identifyDrugKey('Coumadin 5mg')).toBe('warfarin');
    expect(identifyDrugKey('بنادول إكسترا')).toBe('paracetamol');
  });
  it('detects aspirin + warfarin', () => {
    const r = checkInteractions([med({ name: 'Aspirin' }), med({ name: 'Warfarin' })]);
    expect(r.some(i => i.severity === 'high')).toBe(true);
  });
});

describe('added interactions', () => {
  const pair = (a: string, b: string) => checkInteractions([med({ name: a }), med({ name: b })]);
  it('theophylline + ciprofloxacin (either order, Arabic names)', () => {
    expect(pair('ثيوفيلين', 'Ciprofloxacin')[0]?.severity).toBe('high');
    expect(pair('Cipro', 'Euphylline')[0]?.severity).toBe('high');
  });
  it('amiodarone + warfarin, rifampicin + warfarin', () => {
    expect(pair('Cordarone', 'Marcoumar Warfarin')[0]?.severity).toBe('high');
    expect(pair('Rifampicin', 'Warfarin')[0]?.severity).toBe('high');
  });
  it('prednisolone + ibuprofen is moderate', () => {
    expect(pair('Prednisolone', 'Ibuprofen')[0]?.severity).toBe('moderate');
  });
  it('no false alarm for unrelated drugs', () => {
    expect(pair('Theophylline', 'Amoxicillin')).toHaveLength(0);
  });
  it('covers expanded everyday clinical interactions (Arabic & English)', () => {
    expect(pair('فولتارين', 'إليكويس')[0]?.severity).toBe('high');
    expect(pair('كونكور', 'أيزوبتين')[0]?.severity).toBe('high');
    expect(pair('إلتروكسين', 'فيروجلوبين')[0]?.severity).toBe('moderate');
    expect(pair('فلاجيل', 'وارفارين')[0]?.severity).toBe('high');
    expect(pair('كولشيسين', 'كلاسيد')[0]?.severity).toBe('high');
    expect(pair('زاناكس', 'ترامادول')[0]?.severity).toBe('high');
    expect(pair('لازيكس', 'ديجوكسين')[0]?.severity).toBe('high');
    expect(pair('ديوفان', 'ألداكتون')[0]?.severity).toBe('high');
    expect(pair('سياليس', 'نيتروجليسرين')[0]?.severity).toBe('high');
  });
  it('detects interactions for combination drugs containing multiple active ingredients', () => {
    expect(pair('Paracetamol + Ibuprofen', 'Warfarin')[0]?.severity).toBe('high');
  });
});
