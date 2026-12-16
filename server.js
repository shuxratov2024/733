// 733.uz — static portfolio server + contact form API (no external deps)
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
const DATA = path.join(__dirname, 'data');
const { TG_BOT_TOKEN, TG_CHAT_ID } = process.env;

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

// --- simple per-IP rate limit: 5 messages / 10 min ---
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 5;
}
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}
const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8' });

function readBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

async function sendTelegram(msg) {
  if (!TG_BOT_TOKEN || !TG_CHAT_ID) return false;
  const text =
    `📩 <b>733.uz — yangi xabar</b>\n\n` +
    `👤 <b>Ism:</b> ${esc(msg.name)}\n` +
    `📞 <b>Aloqa:</b> ${esc(msg.contact)}\n\n` +
    `💬 ${esc(msg.message)}\n\n` +
    `<i>${msg.date} · ${esc(msg.ip)}</i>`;
  const r = await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TG_CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Telegram ${r.status}: ${await r.text()}`);
  return true;
}

async function handleContact(req, res) {
  const ip = (req.headers['x-real-ip'] || req.socket.remoteAddress || '').toString();
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { ok: false, error: "Noto'g'ri so'rov" }); }

  // honeypot: bots fill the hidden field — pretend success
  if (body.website) return json(res, 200, { ok: true });

  const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
  const msg = {
    name: clean(body.name, 80),
    contact: clean(body.contact, 120),
    message: clean(body.message, 2000),
    ip,
    date: new Date().toISOString(),
  };
  if (!msg.name || !msg.contact || msg.message.length < 5) {
    return json(res, 400, { ok: false, error: "Iltimos, barcha maydonlarni to'ldiring" });
  }
  if (limited(ip)) return json(res, 429, { ok: false, error: "Juda ko'p urinish, birozdan so'ng qayta urining" });

  // always keep a local copy so no message is lost
  await fsp.mkdir(DATA, { recursive: true });
  await fsp.appendFile(path.join(DATA, 'messages.jsonl'), JSON.stringify(msg) + '\n');

  try {
    await sendTelegram(msg);
  } catch (err) {
    console.error('[contact] Telegram error:', err.message);
  }
  console.log(`[contact] ${msg.date} ${msg.name} <${msg.contact}>`);
  return json(res, 200, { ok: true });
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
    if (req.url.startsWith('/api/contact')) {
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed' });
      return await handleContact(req, res);
    }
    if (req.url === '/api/health') return json(res, 200, { ok: true });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return await serveStatic(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, 500, { ok: false, error: 'Server xatosi' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`733.uz portfolio: http://127.0.0.1:${PORT}  (telegram: ${TG_BOT_TOKEN && TG_CHAT_ID ? 'on' : 'off'})`);
});
