import './style.css';
import { initI18n } from './i18n.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const panels = [...document.querySelectorAll('main > section')].map((el) => ({ el, body: el.querySelector('.body'), title: el.querySelector('h1, h2'), words: [] }));
const clamp = (v) => Math.min(1, Math.max(0, v));

// Headings are split into words, so each word can darken on its own
function split() {
  for (const p of panels) {
    p.words = p.title.textContent.trim().split(/\s+/).map((w) => Object.assign(document.createElement('span'), { textContent: w }));
    p.title.replaceChildren(...p.words.flatMap((w, i) => (i ? [' ', w] : [w])));
  }
  measure();
}

// Panels stick to the top and the next one slides over. A panel taller than the screen sticks by its bottom edge.
function measure() {
  let y = 0;
  for (const p of panels) {
    const height = p.el.offsetHeight;
    y += parseFloat(getComputedStyle(p.el).marginTop);
    p.start = y;
    p.extra = Math.max(0, height - innerHeight);
    p.el.style.top = `${-p.extra}px`;
    y += height;
  }
  draw();
}

function draw() {
  if (reduced) return;
  const vh = innerHeight;
  panels.forEach((p, i) => {
    // The words of the heading fill in one after another while the panel arrives
    const arrive = i === 0 ? 1 : clamp((scrollY - p.start + vh * 0.6) / (vh * 0.56));
    p.words.forEach((w, n) => { w.style.opacity = 0.16 + 0.84 * clamp(arrive * (p.words.length + 0.5) - n); });
    // While the next panel covers this one, its text drifts up a little
    const next = panels[i + 1];
    p.body.style.transform = next ? `translateY(${-18 * clamp((scrollY - next.start + vh) / vh)}vh)` : '';
  });
}

let queued = false;
addEventListener('scroll', () => {
  if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); }
}, { passive: true });
addEventListener('resize', measure);
document.fonts?.ready.then(measure);

// Keyboard: a focused link may sit under the panels that cover it, so go back to its own panel
document.querySelector('main').addEventListener('focusin', (e) => {
  if (!e.target.matches(':focus-visible')) return;
  const i = panels.findIndex((p) => p.el.contains(e.target)), next = panels[i + 1];
  if (scrollY < panels[i].start - 1 || (next && scrollY > next.start - innerHeight)) scrollTo(0, panels[i].start + panels[i].extra);
});

initI18n(split);
