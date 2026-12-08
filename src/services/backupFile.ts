import { Capacitor } from '@capacitor/core';
import type { DoseLog, DriveBackupPayload, Medication, UserProfile, VitalReading } from '../types/medication';

/**
 * Backup file: export all medications + dose log to a JSON file the user can
 * keep anywhere (Drive, WhatsApp, email…), optionally encrypted with a
 * password (AES-GCM, key from PBKDF2-SHA256), and import it again.
 */

interface EncryptedBackup {
  app: 'medication-alarm';
  encrypted: true;
  v: 1;
  salt: string;
  iv: string;
  data: string;
}

const PBKDF2_ITERATIONS = 250_000;

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function buildBackupText(
  medications: Medication[],
  doseLogs: DoseLog[],
  password?: string,
  userProfile?: UserProfile,
  vitals?: VitalReading[]
): Promise<string> {
  const payload: DriveBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'MediRemind - Smart Medication Reminder',
    medications,
    doseLogs,
    ...(userProfile ? { userProfile } : {}),
    ...(vitals && vitals.length > 0 ? { vitals } : {}),
  };
  const json = JSON.stringify(payload);
  if (!password) return json;

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(json)));
  const wrapped: EncryptedBackup = { app: 'medication-alarm', encrypted: true, v: 1, salt: b64(salt), iv: b64(iv), data: b64(cipher) };
  return JSON.stringify(wrapped);
}

export const isEncryptedBackup = (text: string): boolean => {
  try {
    return JSON.parse(text)?.encrypted === true;
  } catch {
    return false;
  }
};

/** Throws 'WRONG_PASSWORD' or 'INVALID_FILE'. */
export async function parseBackupText(text: string, password?: string): Promise<DriveBackupPayload> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('INVALID_FILE');
  }
  let payload = parsed as DriveBackupPayload;
  const enc = parsed as Partial<EncryptedBackup>;
  if (enc && enc.encrypted) {
    if (!password) throw new Error('WRONG_PASSWORD');
    try {
      const key = await deriveKey(password, unb64(enc.salt!));
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(enc.iv!) }, key, unb64(enc.data!));
      payload = JSON.parse(new TextDecoder().decode(plain));
    } catch {
      throw new Error('WRONG_PASSWORD');
    }
  }
  if (!payload || !Array.isArray(payload.medications) || !Array.isArray(payload.doseLogs)) {
    throw new Error('INVALID_FILE');
  }
  return payload;
}

/** Saves the file: share sheet on Android (Drive, WhatsApp, Files…), download in a browser. */
export async function saveBackupFile(text: string, fileName: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const written = await Filesystem.writeFile({ path: fileName, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: fileName, files: [written.uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
