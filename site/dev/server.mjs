// Local dev server: static files + /api/* handlers, mimicking Vercel.
// Usage: node dev/server.mjs   (PORT env to override 7500)
import http from 'node:http';
import { stat, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 7500;
const PROD = process.env.NODE_ENV === 'production';

// ---- env
const envFile = path.join(ROOT, '.env.local');
if (existsSync(envFile)) { process.loadEnvFile(envFile); console.log('[dev] loaded .env.local'); }
if (!PROD && !process.env.ADMIN_PASSWORD) {
  process.env.ADMIN_PASSWORD = 'kartik-dev';
  console.warn('[dev] WARNING: ADMIN_PASSWORD not set, using dev password "kartik-dev"');
}
if (!PROD && !process.env.SESSION_SECRET) {
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  console.warn('[dev] WARNING: SESSION_SECRET not set, using a random one (sessions reset on restart)');
}
if (PROD) {
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD === 'kartik-dev') throw new Error('Set a strong ADMIN_PASSWORD for production.');
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error('Set a random SESSION_SECRET of at least 32 characters for production.');
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.SITE_DATA_DIR) throw new Error('Set SITE_DATA_DIR or BLOB_READ_WRITE_TOKEN for production storage.');
  if (process.env.SITE_DATA_DIR) {
    if (!path.isAbsolute(process.env.SITE_DATA_DIR)) throw new Error('SITE_DATA_DIR must be an absolute path.');
    const dataDir = path.resolve(process.env.SITE_DATA_DIR);
    if (dataDir === ROOT || dataDir.startsWith(ROOT + path.sep)) throw new Error('SITE_DATA_DIR must be outside the public site directory.');
  }
} else if (!process.env.BLOB_READ_WRITE_TOKEN) console.log('[dev] no BLOB_READ_WRITE_TOKEN: reading/writing data/site.json and dev/.data/*.json on disk');

// Same rewrites as vercel.json.
const REWRITES = [
  [/^\/hi\/[^/]+\/?$/, '/studio/index.html'], // the current studio reads the recruiter slug from the path
  [/^\/room\/?$/, '/studio/index.html'], // compatibility for previously shared entrance links
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.map': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm',
};

// Never serve these (mirrors what Vercel would not expose as static files).
const BLOCKED = /(^|\/)\.|^\/(api|dev|node_modules)(\/|$)|^\/(server\.mjs|package(-lock)?\.json|vercel\.json)$/;

function sendText(res, code, msg) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(msg);
}

async function resolveStatic(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath); } catch { return null; }
  if (p.includes('\0') || p.includes('\\')) return null;
  p = path.posix.normalize(p);
  if (!p.startsWith('/') || p.split('/').includes('..') || BLOCKED.test(p)) return null;
  const abs = path.resolve(ROOT, '.' + p);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null;
  // cleanUrls: /x -> /x.html, /dir -> /dir/index.html
  const candidates = [abs];
  if (!path.extname(abs)) candidates.push(abs + '.html');
  candidates.push(path.join(abs, 'index.html'));
  for (const c of candidates) {
    try { const s = await stat(c); if (s.isFile()) return c; } catch { /* next */ }
  }
  return null;
}

// ---- API: adapt Node req/res to what the handlers (and Vercel) expect
const modCache = new Map();
async function loadHandler(rel) {
  const file = path.join(ROOT, 'api', rel + '.js');
  if (!file.startsWith(path.join(ROOT, 'api') + path.sep) || path.basename(file).startsWith('_') || rel.split('/').some((s) => s.startsWith('_'))) return null;
  let s;
  try { s = await stat(file); } catch { return null; }
  const key = file + ':' + s.mtimeMs; // re-import when the route file changes
  if (!modCache.has(key)) modCache.set(key, import(pathToFileURL(file).href + '?v=' + s.mtimeMs));
  return (await modCache.get(key)).default;
}

function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(Object.assign(new Error('too_large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

// GitHub push notification. Signature is checked against the unmodified body
// before parsing JSON. systemd.path watches the trigger file and starts the
// existing deployment service; the minute timer remains a fallback.
async function handleGitHubWebhook(req, res) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  const trigger = process.env.GITHUB_DEPLOY_TRIGGER;
  if (!secret || !trigger) return sendText(res, 404, 'Not found');
  if (req.method !== 'POST') return sendText(res, 405, 'Method not allowed');
  const raw = await readBody(req, 2 * 1024 * 1024);
  const signature = req.headers['x-hub-signature-256'];
  const expected = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
  if (typeof signature !== 'string' || signature.length !== expected.length ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return sendText(res, 401, 'Invalid signature');
  }
  let payload;
  try { payload = JSON.parse(raw.toString('utf8')); }
  catch { return sendText(res, 400, 'Invalid JSON'); }
  if (req.headers['x-github-event'] === 'ping') return sendText(res, 200, 'pong');
  if (req.headers['x-github-event'] !== 'push' ||
      payload?.repository?.full_name !== 'KartikSakhuja02/portfolio-website' ||
      payload?.ref !== 'refs/heads/main' || payload?.deleted) {
    return sendText(res, 200, 'Ignored');
  }
  await writeFile(trigger, `${Date.now()}\n`);
  return sendText(res, 202, 'Deployment queued');
}

function decorate(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => { if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); return res; };
  res.send = (b) => { if (typeof b === 'object' && !Buffer.isBuffer(b)) return res.json(b); res.end(b); return res; };
  return res;
}

async function handleApi(req, res, url) {
  const rel = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '');
  if (!/^[a-z0-9/_-]+$/i.test(rel)) return sendText(res, 404, 'Not found');
  const handler = await loadHandler(rel);
  if (!handler) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end('{"error":"not_found"}'); }
  req.query = Object.fromEntries(url.searchParams);
  if (!['GET', 'HEAD'].includes(req.method)) {
    const raw = await readBody(req);
    const ct = req.headers['content-type'] || '';
    if (/application\/json/i.test(ct)) {
      if (!raw.length) req.body = null;
      else { try { req.body = JSON.parse(raw.toString('utf8')); } catch { req.body = raw.toString('utf8'); } }
    } else if (/application\/x-www-form-urlencoded/i.test(ct)) req.body = Object.fromEntries(new URLSearchParams(raw.toString('utf8')));
    else req.body = raw.length ? raw.toString('utf8') : undefined;
  }
  await handler(req, decorate(res));
}

const server = http.createServer(async (req, res) => {
  const t0 = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || HOST}`);
  try {
    if (url.pathname === '/hooks/github') {
      await handleGitHubWebhook(req, res);
    } else if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed');
      const rewrite = REWRITES.find(([re]) => re.test(url.pathname));
      const file = await resolveStatic(rewrite ? rewrite[1] : url.pathname);
      if (!file) return sendText(res, 404, 'Not found');
      const body = await readFile(file);
      const headers = {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      };
      if (url.pathname.startsWith('/admin')) headers['X-Frame-Options'] = 'DENY';
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
    }
  } catch (e) {
    console.error('[dev]', req.method, url.pathname, e);
    if (!res.headersSent) sendText(res, e.status || 500, e.status === 413 ? 'Payload too large' : 'Internal error');
    else res.end();
  } finally {
    if (url.pathname.startsWith('/api/')) console.log(`[dev] ${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - t0}ms`);
  }
});

server.listen(PORT, HOST, () => console.log(`[${PROD ? 'prod' : 'dev'}] Kartik XP on http://${HOST}:${PORT}  (admin: http://${HOST}:${PORT}/admin)`));
