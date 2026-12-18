// 733.uz — static portfolio server (no external deps)
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Minimal .env loader
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* .env is optional */ }

const PORT = Number(process.env.PORT) || 3005;
const DIST = path.join(__dirname, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}
const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8' });

// Is Swaply answering? Checked at most once a minute, whatever the traffic.
let statusCache = { at: 0, value: null };
function swaplyStatus() {
  if (Date.now() - statusCache.at < 60_000) return statusCache.value;
  const started = performance.now();
  const value = fetch('https://swaply.uz/', { method: 'HEAD', signal: AbortSignal.timeout(5000) })
    .then((r) => ({ up: r.status < 500, ms: Math.round(performance.now() - started) }))
    .catch(() => ({ up: false }));
  statusCache = { at: Date.now(), value };
  return value;
}

async function serveStatic(req, res) {
  const url = new URL(req.url, 'http://x');
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(DIST, rel));
  if (file !== DIST && !file.startsWith(DIST + path.sep)) return send(res, 403, 'Forbidden');

  let target = file;
  try {
    const st = await fsp.stat(target);
    if (st.isDirectory()) target = path.join(target, 'index.html');
  } catch {
    target = path.join(DIST, 'index.html'); // SPA-style fallback
  }
  try {
    const data = await fsp.readFile(target);
    const ext = path.extname(target);
    const cache = target.includes(`${path.sep}assets${path.sep}`)
      ? 'public, max-age=31536000, immutable'
      : 'no-cache';
    send(res, 200, req.method === 'HEAD' ? undefined : data, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache });
  } catch {
    send(res, 404, 'Not found');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/health') return json(res, 200, { ok: true });
    if (req.url === '/api/status') return json(res, 200, { swaply: await swaplyStatus() });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return await serveStatic(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, 500, { ok: false, error: 'Server xatosi' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`733.uz portfolio: http://127.0.0.1:${PORT}`);
});
