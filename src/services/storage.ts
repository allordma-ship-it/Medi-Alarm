import type { DoseLog, Medication, UserProfile, VitalReading } from '../types/medication';

const MEDS_STORAGE_KEY = 'mediremind_medications_v1';
const LOGS_STORAGE_KEY = 'mediremind_doselogs_v1';
const VITALS_STORAGE_KEY = 'mediremind_vitals_v1';

export function getStoredMedications(): Medication[] {
  try {
    const raw = localStorage.getItem(MEDS_STORAGE_KEY);
    // New installs start empty (no demo data)
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load medications from storage', e);
    return [];
  }
}

export function saveStoredMedications(medications: Medication[]): void {
  try {
    localStorage.setItem(MEDS_STORAGE_KEY, JSON.stringify(medications));
  } catch (e) {
    console.error('Failed to save medications to storage', e);
  }
}

export function getStoredDoseLogs(): DoseLog[] {
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    // New installs start empty (no demo data)
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load logs from storage', e);
    return [];
  }
}

export function saveStoredDoseLogs(logs: DoseLog[]): void {
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch (e) {
    console.error('Failed to save dose logs', e);
  }
}

export function getStoredVitals(): VitalReading[] {
  try {
    const raw = localStorage.getItem(VITALS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load vitals from storage', e);
    return [];
  }
}

export function saveStoredVitals(vitals: VitalReading[]): void {
  try {
    localStorage.setItem(VITALS_STORAGE_KEY, JSON.stringify(vitals));
  } catch (e) {
    console.error('Failed to save vitals', e);
  }
}

const PROFILE_STORAGE_KEY = 'mediremind_user_profile_v1';
const NAME_MIGRATION_KEY = 'mediremind_name_cleanup_v1';
const LEGACY_PLACEHOLDER_NAME = 'ماهر';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '',
  avatarUrl: '',
  ringtone: 'gentle',
  alertMethod: 'visual_sound',
  repeatCount: 3,
  reminderIntervalMinutes: 10,
  ringDurationSeconds: 15,
  alarmVolume: -1,
  defaultSnoozeMinutes: 10,
  theme: 'light',
  fontSize: 'normal',
  updatedAt: new Date().toISOString(),
};

export function getStoredUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(DEFAULT_USER_PROFILE));
      localStorage.setItem(NAME_MIGRATION_KEY, '1');
      return DEFAULT_USER_PROFILE;
    }
    const stored = { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) };
    // One-time cleanup: older versions saved a hard-coded placeholder name
    // as if the user had entered it. Clear it so the user sets their own.
    if (!localStorage.getItem(NAME_MIGRATION_KEY)) {
      localStorage.setItem(NAME_MIGRATION_KEY, '1');
      if (stored.name === LEGACY_PLACEHOLDER_NAME) {
        stored.name = '';
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stored));
      }
    }
    // Older versions saved "المستخدم" as the name when the field was empty
    if (stored.name === 'المستخدم') stored.name = '';
    return stored;
  } catch (e) {
    console.error('Failed to load user profile', e);
    return DEFAULT_USER_PROFILE;
  }
}

export function saveStoredUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save user profile', e);
  }
}

