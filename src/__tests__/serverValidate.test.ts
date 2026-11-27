import { describe, expect, it } from 'vitest';
import { validateSafetyRequest } from '../../server/validate';

describe('AI endpoint input validation', () => {
  it('rejects empty, oversized and malformed requests', () => {
    expect(validateSafetyRequest({}).ok).toBe(false);
    expect(validateSafetyRequest({ medications: [] }).ok).toBe(false);
    expect(validateSafetyRequest({ medications: Array(51).fill({ name: 'x' }) }).ok).toBe(false);
    expect(validateSafetyRequest({ medications: ['x'] }).ok).toBe(false);
    expect(validateSafetyRequest({ medications: [{ name: '   ' }] }).ok).toBe(false);
  });
  it('forwards only the needed fields, length-limited (no notes / ids)', () => {
    const r = validateSafetyRequest({
      medications: [{ id: 'secret-id', name: 'A'.repeat(500), notes: 'private note', times: ['08:00', 'bad', '20:00'], strengthAmount: 500, strengthUnit: 'mg' }],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const m = r.medications[0];
    expect(m.name).toHaveLength(120);
    expect(m.id).toBe('');
    expect((m as unknown as Record<string, unknown>).notes).toBeUndefined();
    expect(m.times).toEqual(['08:00', '20:00']);
  });
  it('ignores non-numeric or absurd numbers', () => {
    const r = validateSafetyRequest({ medications: [{ name: 'X', strengthAmount: '500; drop', doseCount: -3 }] });
    expect(r.ok && r.medications[0].strengthAmount).toBe(0);
    expect(r.ok && r.medications[0].doseCount).toBe(1);
  });
});
