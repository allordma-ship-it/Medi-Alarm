import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authState = { token: 'tok' as string | null };
vi.mock('../services/auth', () => ({
  getAccessToken: async () => authState.token,
  setCachedAccessToken: (t: string | null) => {
    authState.token = t;
  },
}));

import { AUTH_EXPIRED, downloadBackupFromDrive, saveBackupToDrive } from '../services/googleDrive';
import { buildBackupText, isEncryptedBackup } from '../services/backupFile';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('Google Drive backup', () => {
  beforeEach(() => {
    authState.token = 'tok';
  });
  afterEach(() => vi.unstubAllGlobals());

  it('uploads exactly the (encrypted) text it is given', async () => {
    const bodies: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes('?q=')) return json({ files: [] });
      if (init?.method === 'POST') return json({ id: 'f1' });
      bodies.push(String(init?.body));
      return json({});
    }));
    const text = await buildBackupText([{ id: 'a', name: 'Warfarin' }] as never[], [], 'secret-12');
    await saveBackupToDrive(text);
    expect(bodies).toHaveLength(1);
    expect(isEncryptedBackup(bodies[0])).toBe(true);
    expect(bodies[0]).not.toContain('Warfarin');
  });

  it('expired or revoked token: AUTH_EXPIRED and the token is dropped', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { message: 'Invalid Credentials' } }, 401)));
    await expect(saveBackupToDrive('x')).rejects.toThrow(AUTH_EXPIRED);
    expect(authState.token).toBeNull();
  });

  it('download returns the raw text so it can be decrypted', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"encrypted":true}', { status: 200 })));
    expect(await downloadBackupFromDrive('f1')).toBe('{"encrypted":true}');
  });

  it('not signed in: clear error, no request', async () => {
    authState.token = null;
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    await expect(downloadBackupFromDrive('f1')).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });
});
