export type MedicationForm = 
  | 'tablet' 
  | 'capsule' 
  | 'syrup' 
  | 'injection' 
  | 'inhaler' 
  | 'drops' 
  | 'cream' 
  | 'spray' 
  | 'other';

export type FoodInstruction = 
  | 'before_meal' 
  | 'after_meal' 
  | 'with_meal' 
  | 'empty_stomach' 
  | 'anytime';

export type FrequencyType = 
  | 'daily' 
  | 'every_other_day' 
  | 'specific_days' 
  | 'as_needed';

export interface Medication {
  id: string;
  name: string; // e.g. بنادول إكسترا
  genericName?: string; // e.g. Paracetamol + Caffeine
  form: MedicationForm;
  strengthAmount: number; // e.g. 500
  strengthUnit: string; // e.g. mg, ml, mcg, iu
  doseCount: number; // e.g. 1 tablet, 2 tablets, 5 ml
  times: string[]; // e.g. ['08:00', '14:00', '20:00']
  instructions: FoodInstruction;
  frequency: FrequencyType;
  daysOfWeek?: number[]; // 0 = Sunday, 1 = Monday...
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  stock: number; // remaining pills/units
  packSize?: number; // standard refill pack size (e.g. 28, 30)
  lowStockThreshold: number; // alert if <= this
  color: string; // hex or tailwind badge color
  notes?: string;
  maxDailyDose?: number; // max mg or units per 24h
  createdAt: string;
}

export type DoseStatus = 'taken' | 'skipped' | 'missed';

export interface DoseLog {
  id: string;
  medicationId: string;
  medicationName: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  takenAt?: string; // ISO date string when actually taken
  status: DoseStatus;
  notes?: string;
  dosageTaken: string; // e.g. '500 ملغ (قرص واحد)'
  skippedReason?: string;
}

export type WarningSeverity = 'high' | 'moderate' | 'low';

export interface DrugInteraction {
  id: string;
  drugA: string;
  drugB: string;
  severity: WarningSeverity;
  title: string;
  description: string;
  mechanism: string;
  recommendation: string;
}

export interface OverdoseWarning {
  id: string;
  medicationId: string;
  medicationName: string;
  totalScheduledDose: number;
  maxRecommendedDose: number;
  unit: string;
  severity: WarningSeverity;
  message: string;
  /** overdose: one medication above its limit; combined: the same active ingredient
   * from several products together above the limit; duplicate: same ingredient
   * listed twice; units: unusually many tablets per intake */
  kind?: 'overdose' | 'combined' | 'duplicate' | 'units';
}

export type VitalType = 'blood_pressure' | 'blood_sugar' | 'weight' | 'heart_rate' | 'oxygen';

export interface VitalReading {
  id: string;
  type: VitalType;
  value: number; // systolic for BP, or primary reading
  secondaryValue?: number; // diastolic for BP
  unit: string;
  date: string; // YYYY-MM-DD
  recordedAt: string; // ISO timestamp
  notes?: string;
}

export interface DriveBackupPayload {
  version: number;
  exportedAt: string;
  app: string;
  userEmail?: string;
  medications: Medication[];
  doseLogs: DoseLog[];
  userProfile?: UserProfile;
  vitals?: VitalReading[];
}

export type RingtoneOption = 'gentle' | 'chime' | 'bell' | 'pulse';
export type AlertMethodOption = 'sound' | 'sound_vibration' | 'visual_sound' | 'notifications';

export type ThemeOption = 'light' | 'dark' | 'system';
export type FontSizeOption = 'normal' | 'large' | 'xlarge';

export interface UserProfile {
  name: string;
  avatarUrl?: string; // base64 or image url from studio
  ringtone: RingtoneOption;
  alertMethod: AlertMethodOption;
  repeatCount: number; // e.g. 1, 2, 3, 5, 0 for infinite until taken
  reminderIntervalMinutes: number; // interval between repeated reminders (e.g. 5, 10, 15 minutes)
  ringDurationSeconds: number; // how long chime plays (e.g. 5, 10, 15, 30 seconds)
  alarmVolume?: number; // 25 | 50 | 75 | 100 (% of max), -1 or missing = phone's alarm volume
  defaultSnoozeMinutes?: number; // 5 | 10 | 15 | 30
  theme: ThemeOption;
  fontSize?: FontSizeOption;
  updatedAt: string;
}

