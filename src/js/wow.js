/* The shared motion layer, "pressed in ink": what every section of every page gets.
   Headlines rise word by word behind masks, a line at a time, and their blue words fill with ink as they land; numbers
   count up; the avatar's stickers land, float and give a wiggle when tapped; tape banners run; one page hands over to
   the next under a navy sheet carrying the seal. Loops rest off screen, and the reader's Motion switch stops them all.
   Start states live in CSS under html.anim (set in partials/head.html before the first paint) and this file only adds
   classes, so nothing flashes. Nothing is tied to the scroll position, nothing follows the pointer and nothing moves
   on hover. With reduced motion, ?nomotion or Motion off none of it runs, and everything is simply there.
   Timings follow what recent Awwwards Sites of the Day use: words rise 118% over .78s on (.22, 1, .36, 1), 70 to 90ms
   between lines; pops overshoot on (.34, 1.56, .64, 1); wipes run on (.65, 0, .35, 1). */

const html = document.documentElement;
let ready = Promise.resolve();

/* once, the first time an element is on screen, after the page is shown */
export function onView(el, cb, margin = '0px 0px -8% 0px') {
  if (!el) return;
  ready.then(() => {
    if (!('IntersectionObserver' in window)) { cb(); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); cb(); } }, { rootMargin: margin });
    io.observe(el);
  });
}

/* ── Headlines: words behind masks, a line at a time ──────────────────────────────────────────────────────────── */
const NO_SPLIT = 'script,style,svg,.sr-only,[aria-hidden="true"],.w,[data-nosplit]';
export function splitWords(el) {
  if (!el || el.dataset.split) return;
  el.dataset.split = '1';
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement && n.parentElement.closest(NO_SPLIT) && n.parentElement.closest(NO_SPLIT) !== el ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const texts = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.textContent.trim()) texts.push(n);
  texts.forEach((t) => {
    const frag = document.createDocumentFragment();
    /* split on ordinary spaces only: a no-break space keeps two words together, as the author meant */
    t.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
      if (!part) return;
      if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
      const w = document.createElement('span'); w.className = 'w';
      const i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
      w.appendChild(i); frag.appendChild(w);
    });
    t.replaceWith(frag);
  });
}
function lineDelays(el) {
  let line = -1, top = null, k = 0;
  el.querySelectorAll('.w').forEach((w) => {
    const t = w.getBoundingClientRect().top;
    if (top === null || Math.abs(t - top) > 6) { line++; top = t; k = 0; }
    w.style.setProperty('--d', `${line * 90 + k * 26}ms`);
    k++;
  });
}
function rise(el) {
  if (el.classList.contains('rv-split')) return;
  splitWords(el);
  el.style.setProperty('--rv-base', getComputedStyle(el).color);
  el.classList.add('rv-split');
  onView(el, () => { lineDelays(el); requestAnimationFrame(() => el.classList.add('is-in')); });
}

/* ── Numbers: count up as the digits rise ─────────────────────────────────────────────────────────────────────── */
export function countUp(el, { duration = 1300 } = {}) {
  const raw = el.textContent;
  const m = raw.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s);
  if (!m) return;
  const [, pre, num, post] = m;
  const target = parseFloat(num.replace(/,/g, ''));
  const dec = (num.split('.')[1] || '').length, comma = num.includes(',');
  const fmt = (v) => pre + (comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) + post;
  if (!target) return;
  el.classList.add('is-counting');
  const t0 = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / duration), e = 1 - Math.pow(1 - p, 4);
    el.textContent = p < 1 ? fmt(target * e) : raw;
    if (p < 1) requestAnimationFrame(tick); else el.classList.remove('is-counting');
  };
  el.textContent = fmt(0);
  requestAnimationFrame(tick);
}

/* ── Stickers: land with an overshoot, then float; a tap gives them a wiggle ──────────────────────────────────── */
function stickers(scope) {
  scope.querySelectorAll('[data-sticker]').forEach((s) => {
    /* a sticker lands only once its picture is here, so it never lands as an empty box */
    const img = s.querySelector('img');
    const land = () => s.classList.add('is-in');
    onView(s, () => { if (!img || img.complete && img.naturalWidth) land(); else { img.addEventListener('load', land, { once: true }); img.addEventListener('error', land, { once: true }); } }, '0px 0px -4% 0px');
    s.addEventListener('click', () => {
      s.classList.remove('is-poked'); void s.offsetWidth; s.classList.add('is-poked');
    });
  });
}

/* ── Tape banners: one list of real lines, written twice so the loop never shows a seam ───────────────────────── */
function tapes(scope) {
  scope.querySelectorAll('[data-tape]').forEach((t) => {
    if (t.dataset.built) return;
    t.dataset.built = '1';
    const items = t.dataset.tape.split('|').map((s) => s.trim()).filter(Boolean);
    const run = () => items.map((s) => `<span class="tape__item">${s}</span><span class="tape__dot" aria-hidden="true"></span>`).join('');
    const track = document.createElement('div'); track.className = 'tape__track';
    track.innerHTML = `<div class="tape__run">${run()}${run()}</div><div class="tape__run" aria-hidden="true">${run()}${run()}</div>`;
    t.appendChild(track);
    onView(t, () => t.classList.add('is-in'), '0px');
  });
}

/* ── Loops rest when they are off screen ──────────────────────────────────────────────────────────────────────── */
/* The tapes run and the stickers float only while they can be seen (the wrapper is watched, never the moving child). */
function restOffscreen(scope) {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '80px 0px' });
  scope.querySelectorAll('.tape, .stk').forEach((el) => io.observe(el));
}

/* ── The reader's Motion switch, in the footer and the menu ───────────────────────────────────────────────────── */
/* Off stops every loop on this page at once (tapes, floating stickers, the hero's wash, the panels that move on by
   themselves) and is remembered on this device, so the next page opens with everything standing still
   (partials/head.html). Pages listen for `motionchange`. Hidden when the system already asks for less motion. */
export const motionOff = () => html.classList.contains('motion-off');
function motionSwitch() {
  const btns = [...document.querySelectorAll('[data-motion-toggle]')];
  const sync = () => btns.forEach((b) => b.setAttribute('aria-checked', String(!motionOff())));
  btns.forEach((b) => b.addEventListener('click', () => {
    const off = !motionOff();
    html.classList.toggle('motion-off', off);
    try { localStorage.setItem('tq-motion', off ? 'off' : 'on'); } catch (e) { /* storage off: this page only */ }
    sync();
    window.dispatchEvent(new CustomEvent('motionchange', { detail: { off } }));
  }));
  sync();
}
motionSwitch();

/* ── The menu's links rise in one after another ───────────────────────────────────────────────────────────────── */
function menuOrder() {
  document.querySelectorAll('.menu__links a, .menu__foot .btn, .menu__prefs').forEach((a, i) => a.style.setProperty('--i', i));
}

/* ── One page hands over to the next under a navy sheet with the seal ────────────────────────────────────────── */
/* Set up the moment this module runs, before the page's data loads: an arriving page lifts its sheet on the next
   frames (once the first paint of the page is under it), without waiting for data or images. */
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('nomotion') || html.classList.contains('motion-off');
let wipeShown = Promise.resolve();
function pageWipe() {
  const arriving = html.classList.contains('wipe-in');
  if (arriving) {
    try { sessionStorage.removeItem('tq-wipe'); } catch (e) { /* storage off */ }
    wipeShown = new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
        html.classList.add('wipe-out'); html.classList.remove('wipe-in');
        setTimeout(resolve, 220);
        setTimeout(() => html.classList.remove('wipe-out'), 1000);
      }, 60)));
    });
  }
  window.addEventListener('pageshow', (e) => { if (e.persisted) html.classList.remove('is-leaving', 'wipe-in', 'wipe-out'); });
  if (STILL) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.nowipe !== undefined) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (/\.(pdf|xml|txt|zip|png|jpe?g|webp|svg|mp4)$/i.test(url.pathname)) return;
    e.preventDefault();
    try { sessionStorage.setItem('tq-wipe', '1'); } catch (err) { location.href = url.href; return; }
    html.classList.add('is-leaving');
    setTimeout(() => { location.href = url.href; }, 560);
  });
}

pageWipe();

/* Stickers in a page's first view fetch their picture only after the page has loaded, so they never compete with the
   headline for the first paint (they land a beat later anyway). */
function lateImages() {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  document.querySelectorAll('img[data-src]').forEach((i) => { const u = i.dataset.src; i.removeAttribute('data-src'); i.src = u.startsWith('/') ? base + u : u; });
}
if (document.readyState === 'complete') lateImages(); else window.addEventListener('load', lateImages, { once: true });

/* ── Boot ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function initWow({ reduced = false, shown = Promise.resolve(), scope = document } = {}) {
  ready = Promise.all([shown, wipeShown]).then(() => undefined);
  menuOrder();
  tapes(scope); // built either way: with reduced motion they simply stand still
  if (reduced) { html.classList.add('wow-still'); return; }
  restOffscreen(scope);
  scope.querySelectorAll('main .display:not(.hero__title):not([data-nosplit]), main [data-rise], .footer [data-rise]').forEach(rise);
  scope.querySelectorAll('[data-countup]').forEach((el) => onView(el, () => countUp(el)));
  scope.querySelectorAll('[data-inview], .cta').forEach((el) => onView(el, () => el.classList.add('is-in'), '0px 0px -12% 0px'));
  stickers(scope);
}
export { ready as wowReady };
