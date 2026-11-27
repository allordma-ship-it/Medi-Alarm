import type { Medication } from '../src/types/medication';

/**
 * Validates the body of POST /api/ai-safety and keeps only the fields the
 * prompt needs (no notes, ids or other personal data are forwarded), with
 * length limits so the endpoint can't be used for arbitrary prompts.
 */
export type ValidationResult = { ok: true; medications: Medication[] } | { ok: false; error: string };

const MAX_MEDS = 50;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e7 ? v : 0);

export function validateSafetyRequest(body: unknown): ValidationResult {
  const meds = (body as { medications?: unknown })?.medications;
  if (!Array.isArray(meds) || meds.length === 0) return { ok: false, error: 'لم يتم إدخال أدوية بعد.' };
  if (meds.length > MAX_MEDS) return { ok: false, error: 'عدد الأدوية كبير جداً للتحليل.' };

  const clean: Medication[] = [];
  for (const raw of meds) {
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'بيانات الأدوية غير صالحة.' };
    const m = raw as Record<string, unknown>;
    const name = str(m.name, 120).trim();
    if (!name) return { ok: false, error: 'بيانات الأدوية غير صالحة.' };
    clean.push({
      id: '',
      name,
      genericName: str(m.genericName, 120) || undefined,
      form: (str(m.form, 20) || 'other') as Medication['form'],
      strengthAmount: num(m.strengthAmount),
      strengthUnit: str(m.strengthUnit, 20),
      doseCount: num(m.doseCount) || 1,
      times: Array.isArray(m.times) ? m.times.filter(t => typeof t === 'string' && /^\d{2}:\d{2}$/.test(t)).slice(0, 12) : [],
      instructions: (str(m.instructions, 20) || 'anytime') as Medication['instructions'],
      frequency: (str(m.frequency, 20) || 'daily') as Medication['frequency'],
      startDate: '',
      stock: 0,
      lowStockThreshold: 0,
      color: '',
      createdAt: '',
    });
  }
  return { ok: true, medications: clean };
}
