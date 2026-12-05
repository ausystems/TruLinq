import '../../styles/main.css';
import '../../styles/pages/admin.css';
import { boot, busy, toast, stamp, reduced } from '../main.js';
import { esc, href, fmtDate } from '../ui.js';
import { api, ApiError, isBackendUnavailable } from '../api.js';
import { loadSession } from '../data.js';

/* The review desk. Only the trust team gets in: the server checks the role on every request (requireAdmin), and
   this page only decides what to draw. Approving issues the stamp, so the seal is pressed on the application, the
   one place on Trulinq a stamp is actually issued. */
const $ = (s, r = document) => r.querySelector(s);
let status = 'submitted';

const gate = (msg) => { $('[data-gate]').hidden = false; if (msg) $('[data-gate-text]').innerHTML = msg; };
const when = (iso) => fmtDate(String(iso).slice(0, 10));

function rowHTML(r) {
  const b = r.business || {}, id = r.identity || {};
  const open = r.status === 'submitted' || r.status === 'in_review';
  return `<li class="arow" data-id="${esc(r.id)}">
    <div class="arow__main">
      <span class="arow__ref">${esc(r.reference)}</span>
      <a class="arow__who" href="${href(`/members/${encodeURIComponent(r.member.id)}/`)}"><b>${esc(r.member.name)}</b><span>${esc(r.member.company || b.name || '')}</span></a>
      <span class="arow__when">Sent ${when(r.submittedAt)}</span>
      <span class="seal seal--sm arow__seal" data-manual></span>
    </div>
    <dl class="arow__facts">
      <div><dt>ID</dt><dd>${esc([id.idType, id.country].filter(Boolean).join(' · ') || 'Not given')}</dd></div>
      <div><dt>Business</dt><dd>${esc([b.name, b.registration].filter(Boolean).join(' · ') || 'Not given')}</dd></div>
      <div><dt>Registered in</dt><dd>${esc(b.registeredIn || 'Not given')}</dd></div>
      <div><dt>Website</dt><dd>${b.website ? `<a class="link" href="https://${esc(String(b.website).replace(/^https?:\/\//, ''))}" target="_blank" rel="noopener nofollow">${esc(b.website)}</a>` : 'None'}</dd></div>
      <div><dt>Documents</dt><dd>${Number(r.documents) || 0}</dd></div>
    </dl>
    ${open ? `<form class="arow__decide" novalidate>
      <label class="field"><span class="field__label">Note <small>shown to the applicant with a decline</small></span><textarea class="input arow__note" rows="2" maxlength="2000"></textarea></label>
      <label class="switch"><input type="checkbox" data-site><i></i>Website confirmed</label>
      <div class="btn-row">
        ${r.status === 'submitted' ? '<button class="btn btn--ghost btn--sm" type="button" data-decide="in_review"><span>Start review</span></button>' : ''}
        <button class="btn btn--primary btn--sm" type="button" data-decide="approve"><span>Approve and issue the stamp</span></button>
        <button class="btn btn--ghost btn--sm arow__decline" type="button" data-decide="reject"><span>Decline</span></button>
      </div>
    </form>` : ''}
  </li>`;
}

async function loadQueue() {
  const queue = $('[data-queue]'), count = $('[data-count]');
  queue.innerHTML = '<li class="adesk__empty">Loading…</li>';
  try {
    const { requests } = await api.get(`/admin/verification?status=${status}`);
    count.textContent = `${requests.length} application${requests.length === 1 ? '' : 's'}`;
    queue.innerHTML = requests.length ? requests.map(rowHTML).join('') : `<li class="adesk__empty">${status === 'submitted' ? 'Nothing new. Every application has been picked up.' : 'Nothing here.'}</li>`;
    if (status === 'approved') queue.querySelectorAll('.arow__seal').forEach((s) => s.classList.add('is-stamped'));
  } catch (e) { queue.innerHTML = `<li class="adesk__empty">${esc(e.message || 'The queue couldn’t be loaded.')}</li>`; }
}
async function loadLog() {
  const log = $('[data-log]');
  try {
    const { events } = await api.get('/admin/audit?limit=12');
    log.innerHTML = events.length ? events.map((e) => `<li><span>${esc(e.action.replace(/[._]/g, ' '))}</span><time>${when(e.at)}</time></li>`).join('') : '<li><span>No records yet.</span></li>';
  } catch { log.innerHTML = '<li><span>The records couldn’t be loaded.</span></li>'; }
}

function wire() {
  $('[data-filter]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-status]'); if (!b) return;
    status = b.dataset.status;
    $('[data-filter]').querySelectorAll('[data-status]').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
    loadQueue();
  });
  $('[data-queue]').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-decide]'); if (!b) return;
    const row = b.closest('.arow'), decision = b.dataset.decide, note = $('.arow__note', row).value.trim();
    if (decision === 'reject' && note.length < 2) { toast('Add a note: a decline is sent with its reason.'); $('.arow__note', row).focus(); return; }
    busy(b, true);
    try {
      await api.post(`/admin/verification/${encodeURIComponent(row.dataset.id)}/decision`, { decision, ...(note ? { note } : {}), ...(decision === 'approve' ? { websiteVerified: $('[data-site]', row).checked } : {}) });
      if (decision === 'approve') {
        const s = $('.arow__seal', row);
        if (reduced) s.classList.add('is-stamped'); else stamp(s, { delay: .05 });
        toast('Approved. The stamp is on their profile.');
        setTimeout(() => { row.classList.add('is-leaving'); setTimeout(loadQueue, 450); }, reduced ? 0 : 1100);
      } else {
        toast(decision === 'reject' ? 'Declined. The reason goes with it.' : 'Marked as in review.');
        loadQueue();
      }
      loadLog();
    } catch (err) { busy(b, false); toast(err instanceof ApiError ? err.message : 'That didn’t go through. Try again.'); }
  });
  $('[data-recompute]').addEventListener('click', async (e) => {
    const b = e.currentTarget; busy(b, true);
    try { const r = await api.post('/admin/scores/recompute', {}); toast(`Recomputed ${r.recomputed} score${r.recomputed === 1 ? '' : 's'}.`); loadLog(); }
    catch (err) { toast(err.message || 'That didn’t go through.'); }
    finally { busy(b, false); }
  });
}

async function start() {
  const s = await loadSession();
  if (s.offline) { gate(`The review desk needs the live database, and it isn’t connected on this deployment. Applications are safe; nothing is decided here until it is.`); $('[data-admin-lead]').textContent = 'Not connected on this deployment.'; return; }
  if (!s.user) { location.replace(href(`/auth/?next=${encodeURIComponent(href('/admin/'))}`)); return; }
  if (s.user.role !== 'admin') { gate(); return; }
  $('[data-work]').hidden = false;
  wire();
  await Promise.all([loadQueue(), loadLog()]);
}

boot(start);
