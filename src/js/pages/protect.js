import '../../styles/main.css';
import '../../styles/pages/protect.css';
import { boot, reduced } from '../main.js';
import { fmtDate } from '../ui.js';

/* Protection Studio. Everything happens in this tab: the file is read with createImageBitmap, drawn on a canvas, marked
   and saved with an object URL. There is no fetch, no form post and no upload anywhere on this page, which is the
   promise the page makes ("Files never leave your device").
   The mark is the plain Trulinq logo, never the Verified seal: a watermark says who sent a file, it proves nothing
   about the person, and the page says so. */

const T_PATH = 'M28 139H775L654 289H406V938H271V289H28Z';
const D_PATH = 'M473 362H600V487H668V362H763A288 288 0 0 1 763 938H473ZM600 487H763A163 163 0 0 1 763 813H600Z';
const MAX_BYTES = 20 * 1024 * 1024;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_EDGE = 4096; // larger canvases fail on many phones (about 16 megapixels)
const INK = '#0A1633';
const $ = (s, r = document) => r.querySelector(s);
/* the reader's own calendar day (toISOString would give the UTC day, a day off in the evening in America) */
const today = () => { const d = new Date(); return fmtDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); };

/* ── The hero: the reviewer's note is written once the light has passed down the page ── */
function hero() {
  const stage = $('.prhero__stage'), note = stage && stage.querySelector('.prhero__note');
  if (!note) return;
  const still = reduced || !document.documentElement.classList.contains('anim');
  if (still) { note.classList.add('is-written'); return; }
  const write = () => setTimeout(() => note.classList.add('is-written'), 2050);
  if (stage.classList.contains('is-in')) { write(); return; }
  const mo = new MutationObserver(() => { if (stage.classList.contains('is-in')) { mo.disconnect(); write(); } });
  mo.observe(stage, { attributes: true, attributeFilter: ['class'] });
}

/* ── The sample: a contract draft drawn here, so the studio shows its result before anyone picks a file ── */
function roundBar(x, left, top, w, h) { if (!x.roundRect) { x.fillRect(left, top, w, h); return; } x.beginPath(); x.roundRect(left, top, w, h, h / 2); x.fill(); }
function sampleDoc() {
  const W = 1240, H = 1754, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d'), L = 120, R = W - 120;
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H);
  x.fillStyle = INK; x.font = '600 54px Inter, system-ui, sans-serif'; x.fillText('Mutual non-disclosure agreement', L, 200);
  x.fillStyle = '#5A6478'; x.font = '400 26px "Geist Mono", ui-monospace, monospace'; x.fillText('Draft for review', L, 254);
  x.fillStyle = INK; x.fillRect(L, 300, R - L, 3);
  let y = 380;
  const head = (t) => { x.fillStyle = INK; x.font = '600 32px Inter, system-ui, sans-serif'; x.fillText(t, L, y + 24); y += 70; };
  const para = (ws) => { x.fillStyle = '#DCE3EE'; ws.forEach((w) => { roundBar(x, L, y, (R - L) * w, 16); y += 40; }); y += 36; };
  head('Purpose'); para([.97, .92, .95, .58]);
  head('Confidential information'); para([.94, .97, .9, .96, .44]);
  head('Term'); para([.95, .88, .7]);
  head('Return of materials'); para([.93, .96, .62]);
  const sy = H - 250;
  x.fillStyle = INK; x.fillRect(L, sy, 420, 2); x.fillRect(R - 420, sy, 420, 2);
  x.fillStyle = '#5A6478'; x.font = '400 24px "Geist Mono", ui-monospace, monospace'; x.fillText('Party A', L, sy + 46); x.fillText('Party B', R - 420, sy + 46);
  return c;
}

/* ── The marks ── */
function drawMark(ctx, cx, cy, size, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha * .55;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, size * .66, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(1, size * .012); ctx.strokeStyle = INK; ctx.stroke();
  ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(size / 1080, size / 1080);
  ctx.fillStyle = INK; ctx.fill(new Path2D(T_PATH));
  ctx.fillStyle = '#1464DC'; ctx.fill(new Path2D(D_PATH), 'evenodd');
  ctx.restore();
}
function drawNotice(ctx, W, H, owner, date) {
  const band = Math.max(30, Math.round(H * .046));
  const text = `${owner ? `Shared by ${owner} with permission.` : 'Shared with permission.'} Do not copy or forward. Watermarked with Trulinq on ${date}.`;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(0, H - band, W, band);
  ctx.fillStyle = 'rgba(10,22,51,.28)'; ctx.fillRect(0, H - band, W, Math.max(1, band * .03));
  let fs = Math.round(band * .38);
  ctx.font = `500 ${fs}px Inter, system-ui, sans-serif`;
  const room = W - band * 1.2;
  const w = ctx.measureText(text).width;
  if (w > room) { fs = Math.max(8, Math.floor(fs * room / w)); ctx.font = `500 ${fs}px Inter, system-ui, sans-serif`; }
  ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(text, band * .6, H - band / 2);
  ctx.restore();
}
function drawWeave(ctx, W, H, owner, date, a) {
  const fs = Math.max(12, Math.round(Math.min(W, H) / 26));
  const unit = `TRULINQ  ·  ${(owner || 'Protected').toUpperCase()}  ·  ${date.toUpperCase()}        `;
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 6);
  ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const uw = Math.max(ctx.measureText(unit).width, fs * 4), R = Math.hypot(W, H) / 2 + uw, step = fs * 3.4;
  ctx.lineWidth = Math.max(1, fs / 9);
  ctx.strokeStyle = `rgba(255,255,255,${(a * .75).toFixed(3)})`; ctx.fillStyle = `rgba(10,22,51,${a.toFixed(3)})`;
  for (let y = -R, row = 0; y <= R; y += step, row++) {
    for (let x = -R - (row % 2) * uw / 2; x <= R; x += uw) { ctx.strokeText(unit, x, y); ctx.fillText(unit, x, y); }
  }
  ctx.restore();
}

/* ── The studio ── */
function studio() {
  const form = $('[data-studio-form]');
  if (!form) return;
  const canvas = $('[data-canvas]'), ctx = canvas.getContext('2d');
  const file = $('[data-file]'), drop = $('[data-drop]'), dropTitle = $('[data-drop-title]'), dropSub = $('[data-drop-sub]');
  const owner = $('[data-owner]'), strength = $('[data-strength]'), strengthOut = $('[data-strength-out]');
  const logo = $('[data-logo]'), notice = $('[data-notice]'), download = $('[data-download]'), hint = $('[data-hint]');
  const caption = $('[data-caption]'), error = $('[data-error]'), views = [...document.querySelectorAll('[data-view]')];
  const state = { source: null, sample: true, type: 'image/png', base: 'file', name: '', view: 'marked' };

  const showError = (msg) => { error.textContent = msg; error.hidden = false; };
  const hideError = () => { error.hidden = true; error.textContent = ''; };

  function draw() {
    const src = state.source;
    if (!src) return;
    const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
    const k = Math.min(1, MAX_EDGE / Math.max(w0, h0));
    const W = Math.max(1, Math.round(w0 * k)), H = Math.max(1, Math.round(h0 * k));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(src, 0, 0, W, H);
    if (state.view !== 'marked') return;
    const a = Number(strength.value) / 100, name = owner.value.trim().replace(/\s+/g, ' '), date = today();
    drawWeave(ctx, W, H, name, date, a);
    if (logo.checked) drawMark(ctx, W / 2, H / 2, Math.min(W, H) * .2, Math.min(.92, a * 2.6));
    if (notice.checked) drawNotice(ctx, W, H, name, date);
  }
  let queued = false;
  const redraw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; draw(); }); };

  async function open(f) {
    hideError();
    if (!f) return;
    if (!TYPES[f.type]) { showError('That file type isn’t supported. Use a JPG, PNG or WebP image. For a PDF, export each page as an image first.'); return; }
    if (f.size > MAX_BYTES) { showError('That file is over 20 MB. Save a smaller copy and try again.'); return; }
    let img;
    try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
    catch (e) {
      try { img = await new Promise((res, rej) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('decode')); }; i.src = u; }); }
      catch (e2) { showError('That image couldn’t be opened. Try saving it again as a JPG or PNG.'); return; }
    }
    if (state.source && state.source.close) state.source.close();
    Object.assign(state, { source: img, sample: false, type: f.type, name: f.name, base: f.name.replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file' });
    dropTitle.textContent = f.name.length > 42 ? f.name.slice(0, 39) + '…' : f.name;
    dropSub.textContent = `${(f.size / 1048576).toFixed(f.size < 1048576 ? 2 : 1)} MB · choose another`;
    download.disabled = false;
    hint.textContent = 'The copy is drawn on this device and saved straight to it. Nothing is uploaded.';
    draw();
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    caption.textContent = `${f.name}, ${w.toLocaleString('en-US')} × ${h.toLocaleString('en-US')} px${Math.max(w, h) > MAX_EDGE ? `, saved at ${MAX_EDGE.toLocaleString('en-US')} px on the long side` : ''}.`;
    canvas.setAttribute('aria-label', `${f.name} with a Trulinq watermark`);
    canvas.classList.remove('is-fresh'); void canvas.offsetWidth; canvas.classList.add('is-fresh');
  }

  file.addEventListener('change', () => open(file.files && file.files[0]));
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'dragend'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('is-over'); open(e.dataTransfer && e.dataTransfer.files[0]); });

  const syncStrength = () => { strengthOut.textContent = `${strength.value}%`; };
  strength.addEventListener('input', () => { syncStrength(); redraw(); });
  owner.addEventListener('input', redraw);
  logo.addEventListener('change', redraw);
  notice.addEventListener('change', redraw);
  views.forEach((b) => b.addEventListener('click', () => {
    state.view = b.dataset.view;
    views.forEach((v) => { const on = v === b; v.classList.toggle('is-active', on); v.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  form.addEventListener('submit', (e) => e.preventDefault());

  download.addEventListener('click', () => {
    if (state.sample) return;
    const was = state.view;
    if (was !== 'marked') { state.view = 'marked'; draw(); }
    const type = state.type, ext = TYPES[type] || 'png';
    canvas.toBlob((blob) => {
      if (was !== 'marked') { state.view = was; draw(); }
      if (!blob) { showError('That copy couldn’t be made. Try a smaller image.'); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `${state.base}-protected.${ext}`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, type, .92);
  });

  syncStrength();
  const fonts = document.fonts ? Promise.race([document.fonts.load('700 40px Inter'), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  fonts.catch(() => {}).then(() => { state.source = sampleDoc(); draw(); });
}

boot(() => { studio(); hero(); });
