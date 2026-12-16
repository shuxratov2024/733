import './style.css';
import { initScene } from './scene.js';

document.getElementById('year').textContent = new Date().getFullYear();

// 3D scene (fallback silently if WebGL is unavailable)
try {
  initScene(document.getElementById('webgl'));
} catch (err) {
  console.warn('WebGL ishlamadi:', err);
}

// Loader -> ready
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('done');
    document.body.classList.add('ready');
  }, 350);
});

// Nav background on scroll
const nav = document.querySelector('.nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Reveal on scroll + counters
const counters = new WeakSet();
function countUp(el) {
  if (counters.has(el)) return;
  counters.add(el);
  const end = Number(el.dataset.count);
  const start = performance.now();
  const dur = 1400;
  const step = (now) => {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(countUp);
    io.unobserve(e.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  io.observe(el);
});

// 3D tilt on project cards (desktop pointers only)
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
      card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg) translateZ(0)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

// Contact form
const form = document.getElementById('contact-form');
const statusEl = form.querySelector('.form-status');
const btn = form.querySelector('button[type="submit"]');

function setStatus(text, type) {
  statusEl.textContent = text;
  statusEl.className = `form-status ${type || ''}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  let valid = true;
  ['name', 'contact', 'message'].forEach((k) => {
    const field = form.elements[k].closest('.field');
    const bad = !String(data[k] || '').trim() || (k === 'message' && data[k].trim().length < 5);
    field.classList.toggle('invalid', bad);
    if (bad) valid = false;
  });
  if (!valid) {
    setStatus("Iltimos, barcha maydonlarni to'ldiring.", 'err');
    return;
  }

  btn.disabled = true;
  btn.querySelector('span').textContent = 'Yuborilmoqda...';
  setStatus('');
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) throw new Error(json.error || 'Xatolik yuz berdi');
    form.reset();
    setStatus("Rahmat! Xabaringiz yetib keldi — tez orada javob beraman.", 'ok');
  } catch (err) {
    setStatus(`${err.message}. Telegram orqali yozib ko'ring: @ash919`, 'err');
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Yuborish';
  }
});
form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('invalid'));
