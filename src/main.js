import './style.css';
import { initI18n } from './i18n.js';
import { createStage } from './stage.js';

initI18n();

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll('main > section')];
const texts = sections.map((s) => s.firstElementChild);
const narrow = matchMedia('(max-width: 760px)');
let stage = null;
try { stage = createStage(document.getElementById('stage'), reduced); } catch (err) {
  console.warn('WebGL is unavailable:', err);
  document.documentElement.classList.add('flat');
}

// Where the page is: 0 = middle of the first section, 1 = middle of the second …
function progress() {
  const mid = innerHeight / 2;
  const at = sections.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
  if (at[0] >= 0) return 0;
  for (let i = 1; i < at.length; i++) if (at[i] > 0) return i - at[i] / (at[i] - at[i - 1]);
  return at.length - 1;
}
let queued = false;
function update() {
  queued = false;
  const p = progress();
  stage?.goTo(p);
  // The text you are reading is dark, the one that is leaving or arriving is paler
  texts.forEach((el, i) => { el.style.opacity = reduced || narrow.matches ? '' : 1 - 0.8 * Math.min(1, Math.max(0, (Math.abs(i - p) - 0.28) / 0.3)); });
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
addEventListener('scroll', queue, { passive: true });
new ResizeObserver(queue).observe(document.body);
addEventListener('resize', queue);
update();
