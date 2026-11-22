import 'dotenv/config';
import express from 'express';
import path from 'path';
import { analyzeMedicationSafety } from './server/geminiSafety';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Lightweight per-process abuse guard for the public AI endpoint.
// This is not user authentication; use an authenticated gateway for multi-instance deployments.
const aiRequestWindows = new Map<string, { startedAt: number; count: number }>();
const AI_WINDOW_MS = 60_000;
const AI_MAX_REQUESTS_PER_WINDOW = 10;

async function start() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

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

  // AI safety analysis — the Gemini key stays on the server
  app.post('/api/ai-safety', async (req, res) => {
    const now = Date.now();
    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const windowState = aiRequestWindows.get(clientKey);
    if (!windowState || now - windowState.startedAt >= AI_WINDOW_MS) {
      aiRequestWindows.set(clientKey, { startedAt: now, count: 1 });
    } else if (windowState.count >= AI_MAX_REQUESTS_PER_WINDOW) {
      res.setHeader('Retry-After', String(Math.ceil((AI_WINDOW_MS - (now - windowState.startedAt)) / 1000)));
      return res.status(429).json({ error: 'تم تجاوز عدد طلبات الفحص المسموح. حاول مجدداً بعد قليل.' });
    } else {
      windowState.count += 1;
    }

    // Keep the in-memory limiter bounded on long-running public instances.
    if (aiRequestWindows.size > 5000) {
      for (const [key, value] of aiRequestWindows) {
        if (now - value.startedAt >= AI_WINDOW_MS) aiRequestWindows.delete(key);
      }
    }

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
      const language = req.body?.language === 'en' ? 'en' : 'ar';
      const report = await analyzeMedicationSafety(medications, apiKey, language);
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
