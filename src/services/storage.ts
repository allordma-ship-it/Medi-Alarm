import type { DoseLog, Medication, UserProfile } from '../types/medication';

const MEDS_STORAGE_KEY = 'mediremind_medications_v1';
const LOGS_STORAGE_KEY = 'mediremind_doselogs_v1';

export const INITIAL_MEDICATIONS: Medication[] = [
  {
    id: 'med-1',
    name: 'بنادول إكسترا (Panadol Extra)',
    genericName: 'باراسيتامول + كافيين (Paracetamol)',
    form: 'tablet',
    strengthAmount: 500,
    strengthUnit: 'ملغ',
    doseCount: 1,
    times: ['08:00', '14:00', '20:00'],
    instructions: 'after_meal',
    frequency: 'daily',
    startDate: '2026-10-01',
    stock: 24,
    lowStockThreshold: 6,
    color: '#0284c7', // blue
    notes: 'لتخفيف الصداع وآلام المفاصل بعد الأكل',
    maxDailyDose: 4000,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'med-2',
    name: 'جلوكوفاج (Glucophage)',
    genericName: 'ميتفورمين (Metformin)',
    form: 'tablet',
    strengthAmount: 850,
    strengthUnit: 'ملغ',
    doseCount: 1,
    times: ['08:30', '20:30'],
    instructions: 'with_meal',
    frequency: 'daily',
    startDate: '2026-09-15',
    stock: 45,
    lowStockThreshold: 10,
    color: '#10b981', // emerald
    notes: 'مع الوجبة الرئيسية لتنظيم سكر الدم',
    maxDailyDose: 2550,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'med-3',
    name: 'فيتامين د3 (Vitamin D3)',
    genericName: 'كوليكالسيفيرول (Cholecalciferol)',
    form: 'capsule',
    strengthAmount: 5000,
    strengthUnit: 'وحدة دولية (IU)',
    doseCount: 1,
    times: ['12:00'],
    instructions: 'with_meal',
    frequency: 'daily',
    startDate: '2026-10-10',
    stock: 28,
    lowStockThreshold: 5,
    color: '#f59e0b', // amber
    notes: 'حبة واحدة يومياً مع وجبة دهنية لامتصاص أفضل',
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_DOSE_LOGS: DoseLog[] = [
  {
    id: 'log-1',
    medicationId: 'med-1',
    medicationName: 'بنادول إكسترا (Panadol Extra)',
    scheduledDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    scheduledTime: '08:00',
    takenAt: new Date(Date.now() - 86400000 + 15 * 60000).toISOString(),
    status: 'taken',
    dosageTaken: '500 ملغ (قرص واحد)',
    notes: 'تم تناولها بعد الإفطار',
  },
  {
    id: 'log-2',
    medicationId: 'med-2',
    medicationName: 'جلوكوفاج (Glucophage)',
    scheduledDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    scheduledTime: '08:30',
    takenAt: new Date(Date.now() - 86400000 + 40 * 60000).toISOString(),
    status: 'taken',
    dosageTaken: '850 ملغ (قرص واحد)',
    notes: 'أثناء وجبة الإفطار',
  },
  {
    id: 'log-3',
    medicationId: 'med-1',
    medicationName: 'بنادول إكسترا (Panadol Extra)',
    scheduledDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    scheduledTime: '14:00',
    takenAt: new Date(Date.now() - 86400000 + 360 * 60000).toISOString(),
    status: 'taken',
    dosageTaken: '500 ملغ (قرص واحد)',
  },
];

export function getStoredMedications(): Medication[] {
  try {
    const raw = localStorage.getItem(MEDS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(MEDS_STORAGE_KEY, JSON.stringify(INITIAL_MEDICATIONS));
      return INITIAL_MEDICATIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load medications from storage', e);
    return INITIAL_MEDICATIONS;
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
    if (!raw) {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(INITIAL_DOSE_LOGS));
      return INITIAL_DOSE_LOGS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load logs from storage', e);
    return INITIAL_DOSE_LOGS;
  }
}

export function saveStoredDoseLogs(logs: DoseLog[]): void {
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch (e) {
    console.error('Failed to save dose logs', e);
  }
}

const PROFILE_STORAGE_KEY = 'mediremind_user_profile_v1';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'ماهر',
  avatarUrl: '',
  ringtone: 'gentle',
  alertMethod: 'visual_sound',
  repeatCount: 3,
  reminderIntervalMinutes: 10,
  ringDurationSeconds: 15,
  theme: 'light',
  updatedAt: new Date().toISOString(),
};

export function getStoredUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(DEFAULT_USER_PROFILE));
      return DEFAULT_USER_PROFILE;
    }
    return { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) };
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

