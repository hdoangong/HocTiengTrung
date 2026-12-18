import express from 'express';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Simple bounded in-memory audio cache for instant repeated playback
const ttsCache = new Map<string, Buffer>();
const MAX_CACHE_ENTRIES = 300;
const hanziStrokeCache = new Map<string, string>();
const HANZI_DATA_DIR = path.resolve(__dirname, 'node_modules', 'hanzi-writer-data');

function setCache(key: string, buf: Buffer): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, buf);
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  app.get('/api/hanzi-strokes', async (req, res) => {
    const rawChar = typeof req.query.char === 'string' ? req.query.char.trim() : '';
    if (!rawChar || !/^[\u4e00-\u9fff]$/.test(rawChar)) {
      res.status(400).json({ error: 'Invalid Chinese character' });
      return;
    }

    const cached = hanziStrokeCache.get(rawChar);
    if (cached) {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.send(cached);
      return;
    }

    try {
      const filePath = path.join(HANZI_DATA_DIR, `${rawChar}.json`);
      const content = await fs.readFile(filePath, 'utf8');
      if (hanziStrokeCache.size >= 1000) {
        const firstKey = hanziStrokeCache.keys().next().value;
        if (firstKey) hanziStrokeCache.delete(firstKey);
      }
      hanziStrokeCache.set(rawChar, content);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.send(content);
    } catch {
      res.status(404).json({ error: 'Stroke data not found' });
    }
  });

  app.get('/api/tts', async (req, res) => {
    const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
    const speedParam = req.query.speed === 'slow' ? 'slow' : 'normal';

    if (!rawText || rawText.length > 200) {
      res.status(400).json({ error: 'Invalid text parameter' });
      return;
    }

    const cacheKey = `${speedParam}:${rawText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    try {
      const ttsSpeed = speedParam === 'slow' ? '0.3' : '1';
      const upstreamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&ttsspeed=${ttsSpeed}&q=${encodeURIComponent(
        rawText
      )}`;

      const upstreamRes = await fetch(upstreamUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });

      const contentType = upstreamRes.headers.get('content-type') || '';
      if (!upstreamRes.ok || !contentType.includes('audio')) {
        res.status(502).json({ error: 'Upstream TTS unavailable' });
        return;
      }

      const arrayBuf = await upstreamRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      setCache(cacheKey, buffer);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).json({ error: 'TTS fetch failed' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
