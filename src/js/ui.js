/* Shared templates: the seal, portraits, the member card, posts, and the small formatting rules everything uses.
   Everything a member wrote is escaped before it touches markup. */

export const RING = 'TRULINQ · VERIFIED · ENTREPRENEUR ·';
/* Site base path ('/' locally, '/TruLinq/' on GitHub Pages). Every JS-built internal link goes through href(). */
/* `?.`: scripts/gen-members.mjs runs this module in Node at build time, where there is no import.meta.env */
export const BASE = import.meta.env?.BASE_URL || '/';
export const href = (path) => BASE + String(path).replace(/^\//, '');

/* escaping and dates are shared with the build (src/js/html.js), so static and live markup agree */
import { esc, fmtDate } from './html.js';
export { esc, fmtDate };

/* ── The seal ──────────────────────────────────────────────────── */
/* Full: the navy face, the sky-to-royal rim, the turning ring text and the TD mark. Compact (under 56px): no ring
   text, a heavier rim and a larger mark, so the seal stays crisp at avatar size. Gradients and the mark symbol are
   defined once in partials/nav.html. */
let sealN = 0;
export function sealSVG({ compact = false, ring = RING } = {}) {
  if (compact) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle class="seal__disc" cx="50" cy="50" r="48"/>
      <circle cx="50" cy="50" r="44.5" fill="none" stroke="url(#tq-seal-rim)" stroke-width="7"/>
      <use class="seal__mark" href="#tq-mark" x="24" y="24" width="52" height="52"/>
    </svg>`;
  }
  const id = `seal-ring-${++sealN}`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <defs><path id="${id}" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0"/></defs>
    <circle class="seal__disc" cx="50" cy="50" r="48"/>
    <circle cx="50" cy="50" r="46.5" fill="none" stroke="url(#tq-seal-rim)" stroke-width="3"/>
    <g><text class="seal__ring" font-size="9.4" letter-spacing="1.35" fill="var(--seal-ring)"><textPath href="#${id}" textLength="232" lengthAdjust="spacingAndGlyphs">${ring}</textPath></text></g>
    <circle cx="50" cy="50" r="28.5" fill="none" stroke="var(--seal-ring)" stroke-opacity=".4" stroke-width="1"/>
    <use class="seal__mark" href="#tq-mark" x="32" y="32" width="36" height="36"/>
  </svg>`;
}
export function seal({ size = 'md', cls = '', label = 'Trulinq Verified', manual = false } = {}) {
  const compact = size === 'sm' || size === 'xs';
  return `<span class="seal seal--${size} ${cls}" ${manual ? 'data-manual' : ''} role="img" aria-label="${esc(label)}">${sealSVG({ compact })}</span>`;
}

/* ── Portraits ─────────────────────────────────────────────────── */
export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter((w) => /^[\p{L}]/u.test(w) && !/^(jr|sr|ii|iii)\.?$/i.test(w));
  return ((parts[0] || 'T')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
/* Four tones, fixed per member, so a directory of monograms reads as a set of individuals. */
export function toneOf(key) {
  let h = 0; for (const c of String(key || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 4;
}
const PORTRAIT_SIZES = [96, 240, 480, 960];
export function photoSrc(photo, w) {
  if (/^(https?:|data:)/.test(photo)) return photo;
  const size = PORTRAIT_SIZES.find((s) => s >= w) || 960;
  return href(`${photo}-${size}.webp`);
}
/* A member's portrait: their photo when one is published, otherwise a monogram in one of the four tones. `eager` is for
   the one face a page opens on (the hero card, a member's own page): it loads at once, ahead of other pictures. */
export function portrait(m, { size = 96, cls = '', decorative = true, eager = false } = {}) {
  const label = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(m.name)}"`;
  /* a placeholder belongs to no one: a neutral figure, never initials that could read as a real person's */
  if (m.placeholder) return `<span class="portrait portrait--sample ${cls}" aria-hidden="true"><span class="silhouette"></span></span>`;
  if (m.photo) {
    const src2 = photoSrc(m.photo, size * 2);
    return `<img class="portrait ${cls}" src="${photoSrc(m.photo, size)}" srcset="${photoSrc(m.photo, size)} 1x, ${src2} 2x" width="${size}" height="${size}" alt="${decorative ? '' : esc(m.name)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-fade>`;
  }
  return `<span class="portrait portrait--mono ${cls}" data-tone="${toneOf(m.id || m.name)}" ${label}><span>${esc(initials(m.name))}</span></span>`;
}

/* A member page's photo and its seal. scripts/gen-members.mjs writes it into each static page, so the face starts
   loading with the page (it is the largest thing above the fold); src/js/pages/member.js redraws it only when the live
   record differs, keyed by photo and standing, so it never blinks. */
export const memberPhotoKey = (m) => `${m.photo || initials(m.name)}|${isVerified(m) ? 'v' : 'u'}`;
export const memberPhotoHTML = (m) => portrait(m, { size: 360, decorative: false, eager: true }) + (isVerified(m) ? seal({ size: 'lg', label: 'Trulinq Verified' }) : '');

/* ── Status, score and the lines a member card shows ───────────── */
export function statusOf(m) {
  const s = m.status || 'verified';
  return { verified: { key: 'verified', label: 'Trulinq Verified' }, pending: { key: 'pending', label: 'In review' }, revoked: { key: 'revoked', label: 'Stamp revoked' } }[s] || { key: 'unverified', label: 'Not verified' };
}
export const isVerified = (m) => (m.status || 'verified') === 'verified';

export const FACTORS = [
  { key: 'identity', label: 'Identity & business verification', max: 45 },
  { key: 'profile', label: 'Profile completeness', max: 20 },
  { key: 'web', label: 'Web presence', max: 15 },
  { key: 'history', label: 'Account history', max: 10 },
  { key: 'standing', label: 'Standing since verification', max: 10 }
];
export function pointsOf(factors) { return factors.reduce((a, b) => a + b, 0); }
export function scoreOf(factors) { return Math.round(300 + 5.5 * pointsOf(factors)); }
/* Bands as the live product labels them. */
/* Grades exactly as the live product sets them, from the factor points (score = 300 + 5.5 × points): AAA 90+, AA 78,
   A 65, B 50, C 32, else D. Mirrors server/lib/score.ts; tests/backend.test.ts checks the two agree. */
export const GRADES = [
  { min: 90, grade: 'AAA', band: 'Exceptional' }, { min: 78, grade: 'AA', band: 'Excellent' }, { min: 65, grade: 'A', band: 'Strong' },
  { min: 50, grade: 'B', band: 'Fair' }, { min: 32, grade: 'C', band: 'Limited' }, { min: -Infinity, grade: 'D', band: 'Unestablished' }
];
export function gradeOf(score) {
  const points = (score - 300) / 5.5 + 1e-9;
  const g = GRADES.find((x) => points >= x.min) || GRADES[GRADES.length - 1];
  return { grade: g.grade, band: g.band };
}
export function pct(score) { return Math.round(((score - 300) / 550) * 100); }

export const roleLine = (m) => [m.role, m.company].filter(Boolean).join(' · ') || m.headline || '';
export const placeLine = (m) => [m.city, m.region].filter(Boolean).join(', ') || m.country || '';
export const metaLine = (m) => [m.industry, m.city || m.country].filter(Boolean).join(' · ');

/* ── The member card ───────────────────────────────────────────── */
/* The card is the record in miniature: portrait with the stamp on it, name, role, where and what, and the score. */
/* the grade, a bar and the number: how a member card shows the score, also under the homepage's portraits */
export function scoreRow(score) {
  const g = gradeOf(score);
  return `<span class="idcard__score"><b class="idcard__grade">${g.grade}</b><span class="idcard__bar" aria-hidden="true"><i style="--pct:${pct(score)}%"></i></span><span class="idcard__num">${score}</span></span>`;
}

export function idCard(m, { link = true, stamp = 'static', cls = '', sealSize = 'sm', photoSize = 96, eager = false } = {}) {
  const score = m.score ?? scoreOf(m.factors);
  const tag = link ? 'a' : 'div';
  const attrs = link ? `href="${href(`/members/${m.id}/`)}" aria-label="${esc(m.name)}${roleLine(m) ? ', ' + esc(roleLine(m)) : ''}${isVerified(m) ? ', Trulinq Verified' : ''}"` : '';
  const sealHTML = isVerified(m) && stamp !== 'none' ? seal({ size: sealSize, manual: stamp === 'manual' }) : '';
  return `<${tag} class="idcard ${cls}" ${attrs} data-member="${esc(m.id)}">
    <span class="idcard__photo">${portrait(m, { size: photoSize, eager })}${sealHTML}</span>
    <span class="idcard__body">
      <span class="idcard__name">${esc(m.name)}</span>
      <span class="idcard__role">${esc(roleLine(m)) || '&nbsp;'}</span>
      <span class="idcard__meta">${[esc(metaLine(m)), isVerified(m) ? '' : statusOf(m).label].filter(Boolean).join(' · ') || statusOf(m).label}</span>
      ${scoreRow(score)}
    </span>
  </${tag}>`;
}

/* ── Dates ─────────────────────────────────────────────────────── */
export function relTime(iso) {
  const d = new Date(iso); const mins = Math.max(1, Math.round((Date.now() - d.getTime()) / 6e4));
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60); if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24); if (days < 7) return `${days} d ago`;
  return fmtDate(iso);
}
export function durationSince(iso, now = new Date()) {
  const days = Math.max(0, Math.floor((now - new Date(String(iso).slice(0, 10) + 'T12:00:00')) / 864e5));
  if (days < 1) return 'less than a day';
  if (days < 45) return `${days} day${days === 1 ? '' : 's'}`;
  const months = Math.round(days / 30.4375);
  return `${months} month${months === 1 ? '' : 's'}`;
}

/* ── Posts ─────────────────────────────────────────────────────── */
export function postHTML(p, author) {
  const a = author || p.author;
  return `<article class="post" data-post="${esc(p.id)}" data-kind="${esc(p.kind)}">
    <a class="post__avatar" href="${href(`/members/${a.id}/`)}" tabindex="-1" aria-hidden="true">${portrait(a, { size: 44 })}</a>
    <div class="post__main">
      <header class="post__head">
        <a class="post__who" href="${href(`/members/${a.id}/`)}">${esc(a.name)}</a>${isVerified(a) ? seal({ size: 'xs', label: 'Trulinq Verified' }) : ''}
        <span class="post__meta">${a.company ? esc(a.company) + ' · ' : ''}<time datetime="${esc(p.at)}">${relTime(p.at)}</time></span>
        <span class="tag post__kind">${esc(p.kind)}</span>
      </header>
      <p class="post__text">${esc(p.text)}</p>
    </div>
  </article>`;
}

/* ── The top of a member's page ───────────────────────────────── */
/* The lines under the name: the headline, the tags, the verified line and the actions. src/js/pages/member.js draws
   them from the live record and scripts/gen-members.mjs writes the same markup into each static page at build time,
   so the page has its final shape from the first paint and nothing below it moves when the record arrives. */
export function memberHeroParts(m) {
  const verified = isVerified(m);
  const score = m.score ?? scoreOf(m.factors), g = gradeOf(score);
  const role = [m.role, m.company].filter(Boolean).join(' · ');
  const place = [m.city, m.region].filter(Boolean).join(', ') || m.country;
  const site = (m.website || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return {
    headline: m.headline && m.headline !== m.company && m.headline !== role ? m.headline : '',
    tags: [m.industry, place].filter(Boolean).map((t) => `<li class="tag">${esc(t)}</li>`).join('') + `<li class="tag tag--ink">${g.grade} · ${score}</li>`
      + (verified ? '' : `<li class="tag tag--pending">${esc(statusOf(m).label)}</li>`),
    verifiedLine: verified ? `${seal({ size: 'xs' })}<span>Verified by the Trulinq review team on <time datetime="${esc(m.verifiedOn)}">${fmtDate(m.verifiedOn)}</time></span>` : '',
    actions: '<button class="btn btn--primary" type="button" data-endorse><span>Write an endorsement</span></button>'
      + (site ? `<a class="btn btn--ghost" href="https://${esc(site)}" target="_blank" rel="noopener nofollow"><span>Visit ${esc(site.length > 34 ? site.replace(/\/.*$/, '') : site)}</span></a>` : '')
  };
}
