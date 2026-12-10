import { Capacitor } from '@capacitor/core';
import type { FoodInstruction, Medication, MedicationForm } from '../types/medication';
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

export interface ScannedMedicationData {
  name: string;
  genericName?: string;
  form?: MedicationForm;
  strengthAmount?: number;
  strengthUnit?: string;
  packSize?: number;
  instructions?: FoodInstruction;
  notes?: string;
  confidence?: 'high' | 'medium' | 'low';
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

const PREFERRED_DEVICE_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-flash-latest',
];

/** Fetches live generateContent-capable Gemini models for this API key (prefers Flash models). */
async function discoverGeminiModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': apiKey },
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    const models: Array<{ name?: string; supportedGenerationMethods?: string[] }> = Array.isArray(data?.models)
      ? data.models
      : [];
    const usable = models
      .filter(
        m =>
          typeof m.name === 'string' &&
          m.name.includes('gemini') &&
          !m.name.includes('embedding') &&
          !m.name.includes('tts') &&
          !m.name.includes('image') &&
          !m.name.includes('veo') &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map(m => m.name!.replace(/^models\//, ''));
    // Prefer flash models first, newest versions first
    usable.sort((a, b) => {
      const aFlash = a.includes('flash') ? 1 : 0;
      const bFlash = b.includes('flash') ? 1 : 0;
      if (aFlash !== bFlash) return bFlash - aFlash;
      return b.localeCompare(a);
    });
    return usable;
  } catch {
    return [];
  }
}

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

/** Calls Gemini straight from the phone with the user's own key (with automatic live model discovery). */
async function generateJsonOnDevice(parts: GeminiPart[], apiKey: string): Promise<unknown> {
  const tried = new Set<string>();
  let authFailed = false;
  let rateLimited = false;
  let lastErrorMsg = '';

  const tryModels = async (modelList: string[]): Promise<unknown | null> => {
    for (const model of modelList) {
      if (tried.has(model)) continue;
      tried.add(model);
      let res: Response;
      try {
        res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              contents: [{ role: 'user', parts }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );
      } catch {
        throw new Error(tr('تعذر الاتصال بالإنترنت. تحقق من الشبكة وحاول مجدداً.'));
      }
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const rawText =
          data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '{}';
        const cleaned = rawText.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        return JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
      }
      const errBody = await res.json().catch(() => ({}));
      const msg = errBody?.error?.message || '';
      if (res.status === 401 || res.status === 403 || (res.status === 400 && /api.?key/i.test(msg))) {
        authFailed = true;
        lastErrorMsg = msg;
        return null;
      }
      if (res.status === 429) {
        rateLimited = true;
      } else if (res.status !== 404 && msg) {
        lastErrorMsg = msg;
      }
    }
    return null;
  };

  const firstAttempt = await tryModels(PREFERRED_DEVICE_MODELS);
  if (firstAttempt) return firstAttempt;

  // If static names were retired or rate-limited, auto-discover live models available to this key
  if (!authFailed) {
    const discovered = await discoverGeminiModels(apiKey);
    const secondAttempt = await tryModels(discovered.slice(0, 6));
    if (secondAttempt) return secondAttempt;
  }

  if (authFailed) {
    throw new Error(tr('مفتاح Gemini غير صالح. تحقق منه في الإعدادات.'));
  }
  if (rateLimited) {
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
    const promptText = buildSafetyPrompt(medications, getLanguage());
    data = await generateJsonOnDevice([{ text: promptText }], key);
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

const VALID_FORMS: MedicationForm[] = ['tablet', 'capsule', 'syrup', 'drops', 'injection', 'inhaler', 'cream', 'other'];
const VALID_UNITS = ['ملغ', 'غرام', 'مل', 'ميكروغرام', 'وحدة دولية (IU)', 'قطرات', 'بخات', 'قرص'];
const VALID_FOOD: FoodInstruction[] = ['after_meal', 'before_meal', 'with_meal', 'empty_stomach', 'anytime'];

function normalizeUnit(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim().toLowerCase();
  if (!s) return undefined;
  if (VALID_UNITS.includes(raw.trim())) return raw.trim();
  if (s === 'mg' || s.includes('milligram') || s.includes('ملغ') || s.includes('مجم')) return 'ملغ';
  if (s === 'g' || s === 'gm' || s.includes('gram') || s.includes('غرام') || s.includes('جم')) return 'غرام';
  if (s === 'ml' || s.includes('milliliter') || s.includes('مل')) return 'مل';
  if (s === 'mcg' || s === 'ug' || s === 'µg' || s.includes('microgram') || s.includes('ميكرو')) return 'ميكروغرام';
  if (s === 'iu' || s.includes('unit') || s.includes('وحدة')) return 'وحدة دولية (IU)';
  if (s.includes('drop') || s.includes('قطر')) return 'قطرات';
  if (s.includes('puff') || s.includes('spray') || s.includes('بخ')) return 'بخات';
  if (s.includes('tab') || s.includes('قرص')) return 'قرص';
  return undefined;
}

const BOX_SCAN_PROMPT = `أنت صيدلي خبير. اقرأ صورة علبة الدواء أو الشريط أو الوصفة الطبية المرفقة واستخرج بيانات الدواء بدقة بصيغة JSON فقط بدون أي نص إضافي.
الحقول المطلوبة:
{
  "name": "الاسم التجاري للدواء كما يظهر بوضوح على العلبة (بالعربية أو الإنجليزية)",
  "genericName": "الاسم العلمي / المادة الفعالة بالإنجليزية (مثال: Paracetamol أو Metformin أو Amoxicillin + Clavulanic Acid)",
  "form": "واحدة فقط من: tablet, capsule, syrup, drops, injection, inhaler, cream, other",
  "strengthAmount": رقم التركيز فقط بدون وحدة (مثال: 500 أو 20 أو 5، أو null إذا غير واضح),
  "strengthUnit": "واحدة فقط من: ملغ, غرام, مل, ميكروغرام, وحدة دولية (IU), قطرات, بخات, قرص",
  "packSize": رقم عدد الأقراص أو الكبسولات في العبوة إن كان مكتوباً (مثال: 30 أو 20، وإلا null),
  "instructions": "واحدة فقط من: after_meal, before_meal, with_meal, empty_stomach, anytime (أو null إذا غير مذكور)",
  "notes": "ملاحظة عربية قصيرة من سطر واحد عن استخدام الدواء أو أي تعليمات مهمة مكتوبة على العلبة",
  "confidence": "high أو medium أو low"
}
إذا لم تكن الصورة لدواء واضح، أرجع {"name": "", "confidence": "low"}.`;

/** Compresses a camera/gallery image file on-device so Gemini Vision upload is fast and light. */
export function compressImageForAI(file: File, maxDim = 1280, quality = 0.82): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(tr('تعذر قراءة الصورة.')));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error(tr('الملف المختار ليس صورة صالحة.')));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            const fallbackBase64 = dataUrl.split(',')[1] || '';
            resolve({ base64: fallbackBase64, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl });
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressedUrl = canvas.toDataURL('image/jpeg', quality);
          const base64 = compressedUrl.split(',')[1] || '';
          resolve({ base64, mimeType: 'image/jpeg', previewUrl: compressedUrl });
        } catch {
          const fallbackBase64 = dataUrl.split(',')[1] || '';
          resolve({ base64: fallbackBase64, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl });
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/** Scans a medication box/label photo using Gemini Vision and returns structured fields. */
export async function scanMedicationBoxWithAI(
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<ScannedMedicationData> {
  if (!imageBase64) {
    throw new Error(tr('لم يتم التقاط صورة صالحة.'));
  }

  const key = await getDeviceGeminiKey();
  if (!key) {
    throw new Error(tr('أضف مفتاح Gemini أولاً لتفعيل مسح علبة الدواء بالذكاء الاصطناعي.'));
  }

  const raw: any = await generateJsonOnDevice(
    [
      { text: BOX_SCAN_PROMPT },
      { inlineData: { mimeType, data: imageBase64 } },
    ],
    key
  );

  const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
  if (!name) {
    throw new Error(tr('لم يتم التعرف على اسم دواء واضح في الصورة. حاول التقاط صورة أوضح للعلبة.'));
  }

  const form: MedicationForm | undefined = VALID_FORMS.includes(raw?.form) ? raw.form : undefined;
  const strengthAmount =
    typeof raw?.strengthAmount === 'number' && Number.isFinite(raw.strengthAmount) && raw.strengthAmount > 0
      ? raw.strengthAmount
      : typeof raw?.strengthAmount === 'string' && Number(raw.strengthAmount) > 0
      ? Number(raw.strengthAmount)
      : undefined;
  const packSize =
    typeof raw?.packSize === 'number' && Number.isFinite(raw.packSize) && raw.packSize > 0
      ? Math.round(raw.packSize)
      : typeof raw?.packSize === 'string' && Number(raw.packSize) > 0
      ? Math.round(Number(raw.packSize))
      : undefined;
  const instructions: FoodInstruction | undefined = VALID_FOOD.includes(raw?.instructions)
    ? raw.instructions
    : undefined;
  const confidence: 'high' | 'medium' | 'low' =
    raw?.confidence === 'high' || raw?.confidence === 'medium' || raw?.confidence === 'low'
      ? raw.confidence
      : 'medium';

  return {
    name,
    genericName: typeof raw?.genericName === 'string' ? raw.genericName.trim() || undefined : undefined,
    form,
    strengthAmount,
    strengthUnit: normalizeUnit(raw?.strengthUnit),
    packSize,
    instructions,
    notes: typeof raw?.notes === 'string' ? raw.notes.trim() || undefined : undefined,
    confidence,
  };
}

