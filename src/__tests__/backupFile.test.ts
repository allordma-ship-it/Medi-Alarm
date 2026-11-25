import { describe, expect, it } from 'vitest';
import { buildBackupText, isEncryptedBackup, parseBackupText } from '../services/backupFile';

const meds = [{ id: 'a', name: 'X' }] as never[];
const logs = [{ id: 'l', medicationId: 'a' }] as never[];

describe('backup file', () => {
  it('round-trips without a password', async () => {
    const text = await buildBackupText(meds, logs);
    expect(isEncryptedBackup(text)).toBe(false);
    expect((await parseBackupText(text)).medications).toHaveLength(1);
  });
  it('encrypts with a password and needs it to read', async () => {
    const text = await buildBackupText(meds, logs, 'secret-123');
    expect(isEncryptedBackup(text)).toBe(true);
    expect(text).not.toContain('"name":"X"');
    await expect(parseBackupText(text, 'wrong')).rejects.toThrow('WRONG_PASSWORD');
    expect((await parseBackupText(text, 'secret-123')).doseLogs).toHaveLength(1);
  });
  it('rejects files that are not backups', async () => {
    await expect(parseBackupText('{"hello":1}')).rejects.toThrow('INVALID_FILE');
    await expect(parseBackupText('not json')).rejects.toThrow('INVALID_FILE');
  });
});
