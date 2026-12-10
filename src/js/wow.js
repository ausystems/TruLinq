/* The shared motion layer, "pressed in ink": what every section of every page gets.
   Headlines rise word by word behind masks, a line at a time, and their blue words fill with ink as they land; numbers
   count up; the avatar's stickers land, float and give a wiggle when tapped; tape banners run; one page hands over to
   the next under the desk's three sheets, which name where you are going and carry the seal. Loops rest off screen, and the reader's Motion switch stops them all.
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
    /* a frame's timestamp can fall a moment before the clock read at the start, so the progress is held at zero there,
       or the first frame would show a minus sign ("-0") */
    const p = Math.min(1, Math.max(0, (t - t0) / duration)), e = 1 - Math.pow(1 - p, 4);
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
    const run = () => items.map((s) => `<span class="tape__item">${s}</span><span class="tape__sep" aria-hidden="true">/</span>`).join('');
    const track = document.createElement('div'); track.className = 'tape__track';
    track.innerHTML = `<div class="tape__run">${run()}${run()}</div><div class="tape__run" aria-hidden="true">${run()}${run()}</div>`;
    t.appendChild(track);
    onView(t, () => t.classList.add('is-in'), '0px');
  });
}

/* ── Signature moves: every section arrives its own way ───────────────────────────────────────────────────────────
   One desk, many gestures. A document passes under the scanner; papers are dealt onto the desk; a ledger is written
   line by line; letters unfold; a receipt prints; redaction lifts off a file; a phone turns to face you; digits roll
   like the wheels of a date stamp; chips drop onto the board; cards are turned over; a form is handed across. Each
   plays once, as its section arrives, and no move repeats within a page. The start states apply only once this
   script has marked an element (.mv), so without the script everything is simply there. */
const CHOREO = [
  /* home */
  ['.film__frame', 'scan'], ['.doubt__pillars', 'pillars'], ['.score__factors .factors', 'ledger'], ['.feats__index', 'drop'],
  ['.app .phone', 'turn'], ['.quotes__grid', 'fold'], ['.faq__acc', 'print-rows'],
  /* directory */
  ['.dhero__ledger', 'ledger'], ['.dhero__ledger .ledger__row > :last-child', 'roll'], ['.dir__grid', 'deal'], ['.reg', 'print-rows'],
  /* match */
  ['.fits__grid', 'deal'], ['.people__grid', 'stack'], ['.xhow__ledger', 'ledger'],
  /* rooms and feed */
  ['.rooms__index', 'ledger'], ['.rooms .room', 'drawer'], ['.feed__list', 'drop'], ['.feed__rail', 'deal'],
  /* pricing */
  ['.plans__grid', 'deal'], ['.plan__amount', 'roll'], ['.pays__ledger', 'print'], ['.compare .register tbody', 'ledger'], ['.pfaq .acc', 'fold'],
  /* trust */
  ['.means__cols', 'flip'], ['.tdata__promises', 'redact'], ['.matrix tbody', 'ledger'], ['.report__box', 'drawer'], ['.tshort__grid', 'stack'],
  /* verify, contact */
  ['.vwhy__list', 'redact'], ['.channels__grid', 'deal'], ['.letter', 'unfold'], ['.cemail__ledger', 'print'],
  /* request an invitation */
  ['.ihero__next', 'print-rows'], ['.iwho__stack', 'deal'], ['.iwho__ledger', 'ledger'], ['.iq__acc', 'fold'],
  /* blog and guides */
  ['.guides__grid', 'deal'], ['.gstd__list', 'ledger'], ['.guide__checks', 'ledger'], ['.guide__callout', 'drawer'], ['.gmore__grid', 'stack'],
  /* podcast, legal, member */
  ['.pcast-facts__list', 'pillars'], ['.legal__index', 'ledger'], ['.mhero__photo', 'scan'], ['.mhero__details', 'ledger'],
  /* protection studio */
  ['.studio__controls', 'print-rows'], ['.prwhat__desk', 'drop'], ['.prlimits__list--struck', 'strike'],
  /* score samples */
  ['.samples__grid', 'flip'], ['.weights__chart', 'pillars'],
  /* identity check demo */
  ['.idneed__list', 'ledger'],
  /* a live profile */
  ['.anat__read', 'print-rows'],
  /* set a new password */
  ['.rp-side__list', 'ledger'],
  /* your network, messages, notifications, the review desk */
  ['.netgrid', 'stack'], ['.feedn__list', 'print-rows'],
];
export const MOVE_TARGETS = CHOREO.map(([s]) => s).join(', ');
const real = (el) => [...el.children].filter((c) => !c.matches('.skeleton-card, .skeleton, .mv-line, .mv-bar, template, script'));
function rollDigits(el) {
  if (el.dataset.rolled || !/\d/.test(el.textContent)) return false;
  el.dataset.rolled = '1';
  const text = el.textContent.trim(), esc = (c) => c.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let j = 0;
  el.innerHTML = `<span class="sr-only">${esc(text)}</span><span class="roll-w" aria-hidden="true">${[...text].map((c) => (/\d/.test(c)
    ? `<span class="dw" style="--v:${c};--j:${j++}"><span class="dw__s">${'0123456789'.split('').map((d) => `<span>${d}</span>`).join('')}</span></span>`
    : `<span class="dw__c">${esc(c)}</span>`)).join('')}</span>`;
  return true;
}
function prepare(el, kinds) {
  if (kinds.includes('scan') && !el.querySelector(':scope > .mv-line')) el.insertAdjacentHTML('beforeend', '<i class="mv-line" aria-hidden="true"></i>');
  const kids = real(el);
  kids.forEach((c, i) => c.style.setProperty('--i', i));
  if (kinds.includes('print') || kinds.includes('print-rows')) el.style.setProperty('--rows', Math.max(2, kids.length));
  if (kinds.includes('redact')) kids.forEach((c) => { if (!c.querySelector(':scope > .mv-bar')) c.insertAdjacentHTML('beforeend', '<span class="mv-bar" aria-hidden="true"></span>'); });
}
let movesOn = false;
/* pages that draw a list after the data arrives call this, so the list still arrives its own way */
export function refreshMoves(scope = document) { if (movesOn) moves(scope); }
function moves(scope) {
  movesOn = true;
  CHOREO.forEach(([sel, move]) => scope.querySelectorAll(sel).forEach((el) => {
    if (el.dataset.move) return;
    el.dataset.move = move;
    const kinds = move.split(' ');
    if (kinds.includes('roll')) el.removeAttribute('data-countup');
    el.classList.add('mv');
    if (kinds.includes('scan')) prepare(el, kinds);
    /* lists drawn by script wait for their real rows; numbers wait for their figures */
    const go = () => {
      if (kinds.includes('roll') && !rollDigits(el)) return false;
      if (!kinds.includes('roll') && !kinds.includes('scan') && !kinds.includes('turn') && !kinds.includes('drawer') && !kinds.includes('unfold') && !real(el).length) return false;
      prepare(el, kinds);
      requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('is-in'); setTimeout(() => el.classList.add('mv-done'), 3200); }));
      return true;
    };
    onView(el, () => {
      if (go()) return;
      const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
      mo.observe(el, { childList: true, subtree: true, characterData: true });
      setTimeout(() => { mo.disconnect(); if (!el.classList.contains('is-in')) { prepare(el, kinds); el.classList.add('is-in'); setTimeout(() => el.classList.add('mv-done'), 3200); } }, 4000);
    }, '0px 0px -12% 0px');
  }));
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

/* ── One page hands over to the next: the desk's three sheets, the seal, and the name of where you are going ───── */
/* Set up the moment this module runs, before the page's data loads. Leaving: the sheets (ice, cream, navy) slide up
   one after another, the navy one names the destination, the seal is pressed and the guide pops up with the stamp;
   the browser moves on at 560ms. Arriving: partials/nav.html has already written this page's name on the sheet
   before the first paint (from tq-wipe), so the sheets lift away in the opposite order and the page's own entrances
   start as the last one leaves. Nothing waits for data or images. */
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('nomotion') || html.classList.contains('motion-off');
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const GUIDE = `${BASE}/stickers/av-stamp.webp`;
const PLACES = {
  '/': 'Trulinq', '/directory/': 'The directory', '/match/': 'Match', '/rooms/': 'Rooms', '/feed/': 'The feed',
  '/podcast/': 'The PEMF Podcast', '/pricing/': 'Pricing', '/trust/': 'Trust Centre', '/verify/': 'Get verified',
  '/contact/': 'Contact', '/invite/': 'Request an invitation', '/blog/': 'Guides', '/protect/': 'Protection Studio', '/identity-demo/': 'Identity check demo',
  '/score-demo/': 'Score samples', '/profile-sample/': 'A live profile', '/auth/': 'Sign in', '/reset-password/': 'Set a new password',
  '/dashboard/': 'Your dashboard', '/network/': 'Your network', '/messages/': 'Messages', '/notifications/': 'Notifications',
  '/admin/': 'Review desk', '/privacy/': 'Privacy policy', '/terms/': 'Terms of service', '/join/': 'Your invitation'
};
const words = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
/* what to call the page a link leads to: the site's own name for it, or what the link itself says */
function placeOf(url, a) {
  let path = url.pathname;
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length) || '/';
  if (!path.endsWith('/') && !/\.[a-z0-9]+$/i.test(path)) path += '/';
  let name = PLACES[path];
  if (path === '/auth/' && url.searchParams.get('mode') === 'signup') name = 'Create an account';
  if (!name && /^\/members\/[^/]+\/$/.test(path)) name = (a.getAttribute('aria-label') || '').split(',')[0].trim() || words(a.querySelector('b, .idcard__name, .person__text b')) || 'A verified profile';
  if (!name && /^\/rooms\/[^/]+\/$/.test(path)) name = words(a.querySelector('b')) || 'Rooms';
  if (!name && /^\/blog\/[^/]+\/$/.test(path)) name = (a.dataset.place || '').trim() || words(a.querySelector('.gcard__title, h3, b')) || words(a) || 'A guide';
  if (!name) name = words(a) || 'Trulinq';
  if (name.length > 48) name = name.slice(0, 46).replace(/\s+\S*$/, '') + '…';
  return { name, path: `trulinq${path === '/' ? '' : path.replace(/\/$/, '')}`, guide: GUIDE };
}
let wipeShown = Promise.resolve();
/* resolves once an arriving page's last sheet has stopped moving (at once when there was no hand-over) */
let wipeDone = Promise.resolve(), handedIn = false;
export const handOverDone = () => wipeDone;
/* resolves as an arriving page's sheets start to clear (at once without a hand-over): the moment its headline rises */
export const sheetsLifting = () => wipeShown;
/* whether this page arrived through the hand-over: it has then been on screen a while before its scenes start, so
   they play without their usual opening pause */
export const arrivedByHandOver = () => handedIn;
function pageWipe() {
  const arriving = html.classList.contains('wipe-in');
  if (arriving) {
    handedIn = true;
    try { sessionStorage.removeItem('tq-wipe'); } catch (e) { /* storage off */ }
    let done;
    wipeDone = new Promise((resolve) => (done = resolve));
    wipeShown = new Promise((resolve) => {
      /* the name is held a breath so it can be read, then the sheets lift: navy, cream, ice */
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
        html.classList.add('wipe-out'); html.classList.remove('wipe-in');
        setTimeout(resolve, 420);
        setTimeout(done, 1040); // the last sheet (ice: .3s late, .72s long) has stopped
        setTimeout(() => html.classList.remove('wipe-out'), 1200);
      }, 140)));
    });
  }
  /* back and forward from the browser's page cache: nothing stays covered */
  window.addEventListener('pageshow', (e) => { if (e.persisted) html.classList.remove('is-leaving', 'wipe-in', 'wipe-out'); });
  if (STILL) return;
  /* the guide's picture is fetched once the page has settled, so it is already there when a link is followed */
  const warm = () => { const i = new Image(); i.decoding = 'async'; i.src = GUIDE; };
  window.addEventListener('load', () => ('requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 4000 }) : setTimeout(warm, 2500)), { once: true });
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.nowipe !== undefined) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (/\.(pdf|xml|txt|zip|png|jpe?g|webp|svg|mp4)$/i.test(url.pathname)) return;
    e.preventDefault();
    const place = placeOf(url, a);
    try { sessionStorage.setItem('tq-wipe', JSON.stringify(place)); } catch (err) { location.href = url.href; return; }
    const set = (sel, fn) => { const el = document.querySelector(sel); if (el) fn(el); };
    set('[data-wipe-name]', (el) => { el.textContent = place.name; });
    set('[data-wipe-path]', (el) => { el.textContent = place.path; });
    set('[data-wipe-guide]', (el) => { if (el.getAttribute('src') !== place.guide) el.src = place.guide; });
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
  moves(scope); // before the counters, so a number that rolls is not also counted
  scope.querySelectorAll('main .display:not(.hero__title):not([data-nosplit]), main [data-rise], .footer [data-rise]').forEach(rise);
  scope.querySelectorAll('[data-countup]').forEach((el) => onView(el, () => countUp(el)));
  scope.querySelectorAll('[data-inview], .cta').forEach((el) => onView(el, () => el.classList.add('is-in'), '0px 0px -12% 0px'));
  stickers(scope);
}
export { ready as wowReady };
