import './style.css';
import { initI18n } from './i18n.js';
import { createWall } from './pins.js';

initI18n();

const ORDER = ['home', 'pegas', 'swaply', 'vision', 'about', 'contact'];
let current = 'home', wall = null;

const fromHash = () => (ORDER.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');

function show(id) {
  current = id;
  document.querySelectorAll('[data-view]').forEach((v) => v.classList.toggle('on', v.id === id));
  document.querySelectorAll('[data-to]').forEach((a) => {
    if (a.dataset.to === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  wall?.show(id);
}
function go(id) {
  if (id !== current) history.pushState(null, '', id === 'home' ? location.pathname + location.search : `#${id}`);
  show(id);
}
const step = (d) => go(ORDER[(ORDER.indexOf(current) + d + ORDER.length) % ORDER.length]);

try { wall = createWall(document.getElementById('wall'), step); } catch (err) { console.warn('WebGL is unavailable:', err); }
show(fromHash());

document.querySelectorAll('[data-to]').forEach((a) => a.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  go(a.dataset.to);
}));
addEventListener('popstate', () => show(fromHash()));

// Wheel: one notch, one picture (unless the page itself needs to scroll)
let rest = 0;
addEventListener('wheel', (e) => {
  if (e.ctrlKey || document.documentElement.scrollHeight > innerHeight + 2) return;
  const now = performance.now();
  const quiet = now - rest > 180;
  rest = now;
  if (quiet && Math.abs(e.deltaY) > 3) step(Math.sign(e.deltaY));
}, { passive: true });

// Arrows step through the pictures; letters are spelled by the pins
let word = '', timer = 0;
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { word = ''; step(1); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { word = ''; step(-1); return; }
  if (e.key === 'Backspace') word = word.slice(0, -1);
  else if (e.key === 'Escape') word = '';
  else if (/^[\p{L}\p{N}!?.'’]$/u.test(e.key)) word = (word + e.key).slice(-10);
  else return;
  clearTimeout(timer);
  if (!word) { wall?.show(current); return; }
  wall?.spell(word);
  timer = setTimeout(() => { word = ''; wall?.show(current); }, 5000);
});
