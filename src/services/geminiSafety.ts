import { Capacitor } from '@capacitor/core';
import type { Medication } from '../types/medication';
import { getLanguage, tr } from '../i18n';

export interface AISafetyReport {
  summary: string;
  interactions: Array<{
    drugs: string;
    level: 'عالي الخطورة' | 'متوسط' | 'خفيف' | 'آمن';
    note: string;
  }>;
  foodWarnings: string[];
  timingAdvice: string[];
  disclaimer: string;
}

/**
 * Asks the app's own server to run the Gemini analysis.
 * The API key lives only on the server (see server.ts) and is never bundled into the browser.
 */
export async function analyzeMedicationSafetyWithAI(medications: Medication[]): Promise<AISafetyReport> {
  if (medications.length === 0) {
    throw new Error(tr('لم يتم إدخال أدوية بعد.'));
  }

  // In the APK there is no local server: VITE_API_BASE_URL must point to the deployed server.
  const apiBase = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');
  if (Capacitor.isNativePlatform() && !apiBase) {
    throw new Error(tr('الفحص الذكي غير متاح في هذه النسخة: لم يتم ضبط عنوان الخادم.'));
  }

  const response = await fetch(`${apiBase}/api/ai-safety`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ medications, language: getLanguage() }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(tr(data?.error || 'تعذر تشغيل الفحص الذكي حالياً.'));
  }

  return {
    summary: data.summary || '',
    interactions: Array.isArray(data.interactions) ? data.interactions : [],
    foodWarnings: Array.isArray(data.foodWarnings) ? data.foodWarnings : [],
    timingAdvice: Array.isArray(data.timingAdvice) ? data.timingAdvice : [],
    disclaimer: data.disclaimer || tr('هذا التحليل استرشادي ولا يغني عن استشارة الطبيب أو الصيدلي.'),
  };
}
