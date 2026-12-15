import '../../styles/main.css';
import '../../styles/pages/identity-demo.css';
import { boot, stamp, reduced, whenVisible } from '../main.js';

/* The identity check demo: four checks as tabs. Choosing one lays its paper on the desk, reads it and ticks what
   passed; the last is a person's review, where the seal is pressed on the card and the reviewer's note is written.
   Nothing plays until the desk is on screen, and nothing advances by itself: the reader moves through it. */
function walk() {
  const root = document.querySelector('[data-walk]');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[data-walk-tab]')], panels = [...root.querySelectorAll('[data-walk-panel]')];
  const prev = root.querySelector('[data-walk-prev]'), next = root.querySelector('[data-walk-next]'), last = panels.length - 1;
  let at = 0, seen = false;

  const run = (panel) => {
    panel.classList.remove('is-run'); void panel.offsetWidth; panel.classList.add('is-run');
    const seal = panel.querySelector('[data-walk-seal]');
    if (!seal) return;
    if (reduced || seal.classList.contains('is-stamped')) { seal.classList.add('is-stamped'); panel.classList.add('is-stamped'); return; }
    stamp(seal, { delay: 1.15 });
    setTimeout(() => panel.classList.add('is-stamped'), 1600);
  };
  const show = (i, { focus = false } = {}) => {
    at = Math.max(0, Math.min(last, i));
    tabs.forEach((t, k) => { const on = k === at; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== at; });
    root.style.setProperty('--step', at + 1);
    prev.disabled = at === 0;
    next.querySelector('span').textContent = at === last ? 'Start again' : 'Next check';
    if (focus) tabs[at].focus();
    if (seen) run(panels[at]);
  };

  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  root.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    show(to < 0 ? last : to > last ? 0 : to, { focus: true });
  });
  prev.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at === last ? 0 : at + 1));
  show(0);
  whenVisible(root, () => { seen = true; run(panels[at]); }, { rootMargin: '0px 0px -25% 0px' });
}

boot(walk);
