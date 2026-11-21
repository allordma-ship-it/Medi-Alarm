import 'dotenv/config';
import express from 'express';
import path from 'path';
import { analyzeMedicationSafety } from './server/geminiSafety';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function start() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // AI safety analysis — the Gemini key stays on the server
  app.post('/api/ai-safety', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: 'مفتاح الذكاء الاصطناعي غير مهيأ على الخادم.' });
    }
    const medications = req.body?.medications;
    if (!Array.isArray(medications) || medications.length === 0) {
      return res.status(400).json({ error: 'لم يتم إدخال أدوية بعد.' });
    }
    if (medications.length > 50) {
      return res.status(400).json({ error: 'عدد الأدوية كبير جداً للتحليل.' });
    }
    try {
      const report = await analyzeMedicationSafety(medications, apiKey);
      res.json(report);
    } catch (err) {
      console.error('AI safety analysis failed:', err);
      res.status(502).json({ error: 'تعذر تشغيل الفحص الذكي حالياً.' });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediRemind running on http://localhost:${PORT}`);
  });
}

start();
