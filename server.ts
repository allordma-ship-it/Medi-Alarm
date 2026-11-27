import 'dotenv/config';
import express from 'express';
import path from 'path';
import { analyzeMedicationSafety } from './server/geminiSafety';
import { validateSafetyRequest } from './server/validate';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function start() {
  const app = express();
  // Behind Cloud Run / a proxy: use the real client IP for rate limiting
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Allow the Android app (Capacitor WebView origin) to call the API
  const NATIVE_ORIGINS = ['https://localhost', 'http://localhost', 'capacitor://localhost'];
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && NATIVE_ORIGINS.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  // Simple per-IP rate limit so a public server can't be used to drain the Gemini quota
  const RATE_WINDOW_MS = 60 * 60 * 1000;
  const RATE_MAX = Number(process.env.AI_RATE_LIMIT_PER_HOUR) || 20;
  const hits = new Map<string, number[]>();
  const rateLimited = (ip: string) => {
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 10000) hits.clear();
    return recent.length > RATE_MAX;
  };

  // AI safety analysis — the Gemini key stays on the server
  app.post('/api/ai-safety', async (req, res) => {
    if (rateLimited(req.ip || 'unknown')) {
      return res.status(429).json({ error: 'تم تجاوز عدد طلبات الفحص الذكي المسموح بها. حاول لاحقاً.' });
    }
    const checked = validateSafetyRequest(req.body);
    if (!checked.ok) {
      return res.status(400).json({ error: checked.error });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: 'مفتاح الذكاء الاصطناعي غير مهيأ على الخادم.' });
    }
    try {
      const language = req.body?.language === 'en' ? 'en' : 'ar';
      const report = await analyzeMedicationSafety(checked.medications, apiKey, language);
      res.json(report);
    } catch (err) {
      // no request data in the log (health data)
      console.error('AI safety analysis failed:', (err as Error)?.message);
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
