import { GoogleGenAI } from '@google/genai';
import type { Medication } from '../types/medication';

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

export async function analyzeMedicationSafetyWithAI(medications: Medication[]): Promise<AISafetyReport> {
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || (process.env as any)?.GEMINI_API_KEY || '';

  if (!apiKey || medications.length === 0) {
    throw new Error('مفتاح الذكاء الاصطناعي غير متوفر أو لم يتم إدخال أدوية بعد.');
  }

  const ai = new GoogleGenAI({ apiKey });

  const medListString = medications
    .map(
      (m, i) =>
        `${i + 1}. ${m.name} (المادة الفعالة: ${m.genericName || 'غير محدد'}) - الجرعة: ${m.doseCount} × ${m.strengthAmount} ${m.strengthUnit}، المواعيد: ${m.times.join(', ')}، الإرشادات: ${m.instructions}`
    )
    .join('\n');

  const prompt = `
أنت صيدلي استشاري متخصص. حلل قائمة الأدوية التالية المقدمة من مريض للتحقق من التفاعلات الدوائية المحتملة، الجرعات المفرطة، التداخلات مع الأغذية، وأفضل مواعيد لتناولها:

قائمة الأدوية:
${medListString}

أعد تحليلك الطبي الاسترشادي بصيغة JSON حصرية، دون كتل كود نصية غير صالحة، مع الحقول التالية:
{
  "summary": "ملخص عام لحالة الأدوية باللغة العربية",
  "interactions": [
    {
      "drugs": "اسم الدواءين المتداخلين",
      "level": "عالي الخطورة" أو "متوسط" أو "خفيف",
      "note": "شرح مبسط ومباشر للأثر السريري وما يجب فعله"
    }
  ],
  "foodWarnings": [
    "قائمة بالأغذية أو المشروبات التي يجب الحذر منها (مثل الحليب، الجريب فروت، الخضار الورقية، الكافيين...)"
  ],
  "timingAdvice": [
    "نصائح لتحسين أوقات أخذ الأدوية (مثلاً الفصل بساعتين، أخذ دواء معين صباحاً...)"
  ],
  "disclaimer": "تنبيه طبي يوضح أن هذا التحليل استرشادي ولا يغني عن استشارة الطبيب"
}
`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const responseText = response.text?.trim() || '{}';
  return JSON.parse(responseText);
}
