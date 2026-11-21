import { GoogleGenAI } from '@google/genai';
import type { Medication } from '../src/types/medication';

/**
 * Server-side only: the Gemini API key never reaches the browser.
 */
export async function analyzeMedicationSafety(medications: Medication[], apiKey: string, language: 'ar' | 'en' = 'ar') {
  const ai = new GoogleGenAI({ apiKey });

  const medListString = medications
    .map(
      (m, i) =>
        `${i + 1}. ${m.name} (المادة الفعالة: ${m.genericName || 'غير محدد'}) - الجرعة: ${m.doseCount} × ${m.strengthAmount} ${m.strengthUnit}، المواعيد: ${(m.times || []).join(', ')}، الإرشادات: ${m.instructions}`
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

  const languageNote =
    language === 'en'
      ? '\nIMPORTANT: Write every text value (summary, drugs, note, foodWarnings, timingAdvice, disclaimer) in English. Keep the "level" values exactly as the Arabic options listed above.\n'
      : '';

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt + languageNote,
    config: { responseMimeType: 'application/json' },
  });

  return JSON.parse(response.text?.trim() || '{}');
}
