import { GoogleGenAI } from '@google/genai';
import type { Medication } from '../src/types/medication';
import { buildSafetyPrompt } from '../src/shared/safetyPrompt';

/**
 * Server-side only: the Gemini API key never reaches the browser.
 */
export async function analyzeMedicationSafety(medications: Medication[], apiKey: string, language: 'ar' | 'en' = 'ar') {
  const ai = new GoogleGenAI({ apiKey });

  const prompt = buildSafetyPrompt(medications, language);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  return JSON.parse(response.text?.trim() || '{}');
}
