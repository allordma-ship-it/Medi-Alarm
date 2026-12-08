import { Capacitor } from '@capacitor/core';
import type { Medication } from '../types/medication';
import { getLanguage, tr } from '../i18n';
import { buildSafetyPrompt } from '../shared/safetyPrompt';
import { DoseAlarm } from '../plugins/doseAlarm';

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
const DEVICE_KEY_STORAGE = 'mediremind_gemini_key';

/**
 * The user's own Gemini API key (Android app only). Stored encrypted with an
 * Android Keystore key, never in plain localStorage and never in backups.
 * A key saved by an older version in localStorage is moved there once.
 */
export async function getDeviceGeminiKey(): Promise<string> {
  if (!Capacitor.isNativePlatform()) return '';
  let legacy = '';
  try {
    legacy = localStorage.getItem(DEVICE_KEY_STORAGE) || '';
  } catch {
    // storage unavailable
  }
  if (legacy) {
    try {
      await DoseAlarm.secureSet({ name: DEVICE_KEY_STORAGE, value: legacy });
      localStorage.removeItem(DEVICE_KEY_STORAGE); // only after it is safely stored
    } catch {
      return legacy;
    }
  }
  try {
    return (await DoseAlarm.secureGet({ name: DEVICE_KEY_STORAGE })).value || '';
  } catch {
    return '';
  }
}

export async function setDeviceGeminiKey(key: string): Promise<void> {
  await DoseAlarm.secureSet({ name: DEVICE_KEY_STORAGE, value: key.trim() });
  try {
    localStorage.removeItem(DEVICE_KEY_STORAGE);
  } catch {
    // ignore
  }
}

const DEVICE_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

/** Calls Gemini straight from the phone with the user's own key (with automatic model fallback). */
async function analyzeOnDevice(medications: Medication[], apiKey: string): Promise<unknown> {
  let lastStatus = 0;
  let lastErrorMsg = '';
  for (const model of DEVICE_MODELS) {
    let res: Response;
    try {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: buildSafetyPrompt(medications, getLanguage()) }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
    } catch {
      throw new Error(tr('تعذر الاتصال بالإنترنت. تحقق من الشبكة وحاول مجدداً.'));
    }
    lastStatus = res.status;
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const rawText =
        data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '{}';
      const cleaned = rawText.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      return JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    }
    const errBody = await res.json().catch(() => ({}));
    lastErrorMsg = errBody?.error?.message || '';
    // Only stop trying fallback models if the API key itself is rejected
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /api.?key/i.test(lastErrorMsg))) {
      break;
    }
  }
  if (lastStatus === 401 || lastStatus === 403 || (lastStatus === 400 && /api.?key/i.test(lastErrorMsg))) {
    throw new Error(tr('مفتاح Gemini غير صالح. تحقق منه في الإعدادات.'));
  }
  if (lastStatus === 429) {
    throw new Error(tr('تم تجاوز الحد المجاني المؤقت لطلبات Gemini. انتظر دقيقة ثم حاول مجدداً.'));
  }
  throw new Error(tr('تعذر تشغيل الفحص الذكي حالياً.') + (lastErrorMsg ? ` (${lastErrorMsg})` : ''));
}

export async function analyzeMedicationSafetyWithAI(medications: Medication[]): Promise<AISafetyReport> {
  if (medications.length === 0) {
    throw new Error(tr('لم يتم إدخال أدوية بعد.'));
  }

  // In the APK there is no local server: use VITE_API_BASE_URL if it was set at
  // build time, otherwise the user's own key saved on this phone.
  const apiBase = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');
  let data: any;
  if (Capacitor.isNativePlatform() && !apiBase) {
    const key = await getDeviceGeminiKey();
    if (!key) throw new Error(tr('أضف مفتاح Gemini في الإعدادات لتفعيل الفحص الذكي.'));
    data = await analyzeOnDevice(medications, key);
  } else {
    const response = await fetch(`${apiBase}/api/ai-safety`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ medications, language: getLanguage() }),
    });
    data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(tr(data?.error || 'تعذر تشغيل الفحص الذكي حالياً.'));
    }
  }

  return {
    summary: data.summary || '',
    interactions: Array.isArray(data.interactions) ? data.interactions : [],
    foodWarnings: Array.isArray(data.foodWarnings) ? data.foodWarnings : [],
    timingAdvice: Array.isArray(data.timingAdvice) ? data.timingAdvice : [],
    disclaimer: data.disclaimer || tr('هذا التحليل استرشادي ولا يغني عن استشارة الطبيب أو الصيدلي.'),
  };
}
