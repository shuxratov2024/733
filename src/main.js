import './style.css';
import { initI18n, t } from './i18n.js';
import { createCity } from './city.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const town = $('town'), panel = $('panel');
const signs = Object.fromEntries([...document.querySelectorAll('[data-site]')].map((b) => [b.dataset.site, b]));
const touch = matchMedia('(pointer: coarse)').matches;

const visited = new Set();
let city = null, driving = false, nearSite = null, status = null;

const siteName = (id) => t(id === 'contact' ? 'city.contact' : `${id}.name`);

/* ---------- Project panel ---------- */
function openSite(id) {
  visited.add(id);
  signs[id].classList.add('seen');
  renderCockpit();
  if (id === 'contact') {
    setDriving(false);
    $('contact').scrollIntoView();
    return;
  }
  $('panel-title').textContent = siteName(id);
  const body = document.querySelector(`[data-body="${id}"]`).cloneNode(true);
  body.querySelector('[data-ride]').remove();
  $('panel-body').replaceChildren(body);
  if (city) { Object.keys(city.keys).forEach((k) => { city.keys[k] = false; }); }
  if (!panel.open) panel.showModal();
}
$('panel-close').addEventListener('click', () => panel.close());
panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });

/* ---------- Driving ---------- */
function renderCockpit() {
  $('drive-help').textContent = t(touch ? 'drive.touch' : 'drive.keys');
  $('found').textContent = visited.size === 4 ? t('drive.done') : t('drive.found', { n: visited.size });
  const open = $('open-near');
  open.hidden = !(driving && nearSite);
  if (nearSite) open.textContent = t('drive.open', { name: siteName(nearSite) });
}

function setDriving(on) {
  if (!city || driving === on) return;
  driving = on;
  nearSite = null;
  city.setDriving(on);
  town.classList.toggle('driving', on);
  $('cockpit').hidden = !on;
  renderCockpit();
  if (on) { town.scrollIntoView(); $('exit').focus({ preventScroll: true }); } else $('drive').focus({ preventScroll: true });
}

function ride(id) {
  setDriving(false);
  town.scrollIntoView();
  if (!city) { openSite(id); return; }
  Object.values(signs).forEach((s) => s.classList.toggle('going', s === signs[id]));
  city.rideTo(id);
}

try {
  city = createCity($('city'), {
    labels: signs,
    onArrive(id) {
      signs[id].classList.remove('going');
      // the visitor may have scrolled on while the taxi was on its way
      if (town.getBoundingClientRect().bottom > innerHeight * 0.4) openSite(id);
    },
    onNear(id) { nearSite = id; renderCockpit(); },
  });
} catch (err) {
  console.warn('WebGL is unavailable:', err);
  town.classList.add('flat');
}

Object.entries(signs).forEach(([id, el]) => el.addEventListener('click', () => (driving ? openSite(id) : ride(id))));
document.querySelectorAll('.project [data-ride]').forEach((b) => b.addEventListener('click', () => ride(b.dataset.ride)));
$('drive').addEventListener('click', () => setDriving(true));
$('exit').addEventListener('click', () => setDriving(false));
$('open-near').addEventListener('click', () => nearSite && openSite(nearSite));

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
addEventListener('keydown', (e) => {
  if (!driving || panel.open) return;
  if (e.code === 'Escape') { setDriving(false); return; }
  if (e.code === 'Enter' && nearSite && document.activeElement?.id !== 'open-near') { e.preventDefault(); openSite(nearSite); return; }
  if (KEYS[e.code]) { e.preventDefault(); city.keys[KEYS[e.code]] = true; }
});
addEventListener('keyup', (e) => { if (city && KEYS[e.code]) city.keys[KEYS[e.code]] = false; });
addEventListener('blur', () => { if (city) Object.keys(city.keys).forEach((k) => { city.keys[k] = false; }); });

// Scrolling away hands the wheel back
new IntersectionObserver(([e]) => { if (driving && e.intersectionRatio < 0.45) setDriving(false); }, { threshold: [0.45] }).observe(town);

// Touch steering
const stick = $('stick'), knob = stick.firstElementChild;
function pull(e) {
  const r = stick.getBoundingClientRect(), R = r.width / 2;
  let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  city.stick.x = x; city.stick.y = y;
  knob.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
}
function release() { city.stick.x = city.stick.y = 0; knob.style.transform = ''; }
stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); pull(e); });
stick.addEventListener('pointermove', (e) => { if (stick.hasPointerCapture(e.pointerId)) pull(e); });
stick.addEventListener('pointerup', release);
stick.addEventListener('pointercancel', release);

/* ---------- Day and night ---------- */
const isNight = () => root.dataset.theme === 'night';
function renderTheme() {
  $('theme').setAttribute('aria-label', t(isNight() ? 'theme.day' : 'theme.night'));
  $('theme').title = t(isNight() ? 'theme.day' : 'theme.night');
  document.querySelector('meta[name="theme-color"]').content = isNight() ? '#101c52' : '#c5e6e8';
}
city?.setNight(isNight(), true);
$('theme').addEventListener('click', () => {
  root.dataset.theme = isNight() ? 'day' : 'night';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* ignore */ }
  city?.setNight(isNight());
  renderTheme();
});

/* ---------- Brief: options become a Telegram message ---------- */
const form = $('brief-form');
let message = '';
function renderBrief() {
  const f = new FormData(form);
  const label = (k) => t(`brief.${k}`);
  const lower = (s) => (/^(AI|API|Telegram)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
  const extras = f.getAll('with').map((k) => lower(label(k))).join(', ');
  message = [
    t('msg.hi'),
    t('msg.need', { v: lower(label(f.get('type'))) }),
    extras && t('msg.with', { v: extras }),
    t('msg.when', { v: lower(label(f.get('when'))) }),
    f.get('note').trim(),
  ].filter(Boolean).join('\n');
  $('bubble').textContent = message;
  $('send').href = `https://t.me/ash919?text=${encodeURIComponent(message)}`;
  $('copy-status').textContent = '';
}
form.addEventListener('input', renderBrief);
form.addEventListener('submit', (e) => e.preventDefault());
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message);
    $('copy-status').textContent = t('brief.copied');
  } catch {
    $('copy-status').textContent = t('brief.copyFail');
  }
});

/* ---------- Live status of Swaply ---------- */
function renderStatus() {
  if (!status) return;
  document.querySelectorAll('[data-status]').forEach((el) => {
    el.hidden = false;
    el.classList.toggle('down', !status.up);
    el.textContent = status.up ? t('status.up', { ms: status.ms }) : t('status.down');
  });
}
fetch('/api/status').then((r) => (r.ok ? r.json() : null)).then((s) => { status = s?.swaply ?? null; renderStatus(); }).catch(() => {});

/* ---------- Clock ---------- */
function renderClock() {
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Samarkand', hour: '2-digit', minute: '2-digit' }).format(new Date());
  $('clock').textContent = t('footer.time', { time });
}
setInterval(renderClock, 15000);
$('year').textContent = new Date().getFullYear();

document.addEventListener('langchange', () => {
  renderCockpit(); renderTheme(); renderBrief(); renderStatus(); renderClock();
});
initI18n();
