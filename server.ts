import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getPublicSupabaseEnv() {
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const supabaseAnonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();

  const looksValidUrl =
    /^https?:\/\//i.test(supabaseUrl) &&
    !supabaseUrl.includes('YOUR_PROJECT_ID');
  const looksValidKey =
    supabaseAnonKey.length > 20 &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

  return {
    supabaseUrl: looksValidUrl ? supabaseUrl : '',
    supabaseAnonKey: looksValidKey ? supabaseAnonKey : '',
    configured: Boolean(looksValidUrl && looksValidKey),
  };
}

function injectRuntimeEnvIntoHtml(html: string): string {
  const env = getPublicSupabaseEnv();
  const safeJson = JSON.stringify({
    supabaseUrl: env.supabaseUrl,
    supabaseAnonKey: env.supabaseAnonKey,
  }).replace(/</g, '\\u003c');
  const scriptTag = `<script>window.__KARAR_ENV__=${safeJson};</script>`;
  if (html.includes('</head>')) {
    return html.replace('</head>', `  ${scriptTag}\n  </head>`);
  }
  return `${scriptTag}${html}`;
}

async function startServer() {
  const app = express();
  const distDir = path.resolve(__dirname, 'dist');
  const distHtmlPath = path.join(distDir, 'index.html');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event !== 'dev' && fs.existsSync(distHtmlPath));

  app.get('/api/config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicSupabaseEnv());
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api/')) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const htmlWithEnv = injectRuntimeEnvIntoHtml(rawTemplate);
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          htmlWithEnv
        );
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    app.use(express.static(distDir, { index: false }));

    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api/')) {
        return next();
      }
      try {
        const rawHtml = fs.readFileSync(distHtmlPath, 'utf-8');
        res
          .status(200)
          .set({
            'Content-Type': 'text/html',
            'Cache-Control': 'no-cache',
          })
          .end(injectRuntimeEnvIntoHtml(rawHtml));
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Karar Matab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
