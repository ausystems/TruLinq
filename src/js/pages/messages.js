import '../../styles/main.css';
import '../../styles/pages/social.css';
import { boot, busy, toast } from '../main.js';
import { esc, href, relTime } from '../ui.js';
import { api, ApiError } from '../api.js';
import { gate, personHTML } from '../social.js';

/* Messages: conversations on the left, the open thread on the right. ?to=<member> opens (or starts) a thread with
   that member, which is how a profile's Message button arrives here. Reading a thread marks it read with a POST. */
const $ = (s, r = document) => r.querySelector(s);
let open = null;

const when = (iso) => relTime(iso);
async function threads() {
  const { conversations } = await api.get('/me/conversations');
  $('[data-threads]').innerHTML = conversations.length
    ? conversations.map((c) => `<li><button class="thread${open === c.with.id ? ' is-open' : ''}" type="button" data-slug="${esc(c.with.id)}">${personHTML(c.with, { meta: `${c.last.fromMe ? 'You: ' : ''}${c.last.body}` })}<span class="thread__side"><time>${esc(when(c.last.at))}</time>${c.unread ? `<b class="thread__unread" aria-label="${c.unread} unread">${c.unread}</b>` : ''}</span></button></li>`).join('')
    : `<li class="netempty">No messages yet. <a class="link" href="${href('/directory/')}">Find someone</a> in the directory.</li>`;
  return conversations;
}
async function show(slug) {
  open = slug;
  const t = await api.get(`/me/conversations/${encodeURIComponent(slug)}`);
  $('[data-pick]').hidden = true;
  const head = $('[data-with]'); head.hidden = false; head.innerHTML = personHTML(t.with);
  const msgs = $('[data-msgs]'); msgs.hidden = false;
  msgs.innerHTML = t.messages.length ? t.messages.map(msgHTML).join('') : '<li class="inbox__start">No messages yet. Say hello.</li>';
  msgs.scrollTop = msgs.scrollHeight;
  const form = $('[data-compose]'), note = $('[data-compose-note]');
  form.hidden = false;
  form.querySelector('textarea').disabled = !t.canSend; form.querySelector('button').disabled = !t.canSend;
  note.hidden = t.canSend; note.textContent = t.canSend ? '' : 'Messages go between verified members, and one of you isn’t verified yet.';
  document.querySelectorAll('.thread').forEach((b) => b.classList.toggle('is-open', b.dataset.slug === slug));
  if (t.messages.some((m) => !m.fromMe && !m.read)) { await api.post(`/me/conversations/${encodeURIComponent(slug)}/read`, {}); threads(); }
}
const msgHTML = (m) => `<li class="msg${m.fromMe ? ' msg--me' : ''}"><p>${esc(m.body)}</p><time>${esc(when(m.at))}</time></li>`;

boot(async () => {
  if (!(await gate('/messages/'))) return;
  $('[data-threads]').addEventListener('click', (e) => { const b = e.target.closest('[data-slug]'); if (!b) return; history.replaceState(null, '', `?to=${encodeURIComponent(b.dataset.slug)}`); show(b.dataset.slug).catch((err) => toast(err.message)); });
  $('[data-compose]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ta = e.currentTarget.querySelector('textarea'), btn = e.currentTarget.querySelector('button'), body = ta.value.trim();
    if (!body || !open) { ta.focus(); return; }
    busy(btn, true);
    try {
      const { message } = await api.post(`/me/conversations/${encodeURIComponent(open)}`, { body });
      const msgs = $('[data-msgs]'); const start = msgs.querySelector('.inbox__start'); if (start) start.remove();
      msgs.insertAdjacentHTML('beforeend', msgHTML(message).replace('class="msg', 'class="msg is-new'));
      msgs.scrollTop = msgs.scrollHeight; ta.value = '';
      threads();
    } catch (err) { toast(err instanceof ApiError ? err.message : 'That didn’t send. Try again.'); }
    finally { busy(btn, false); ta.focus(); }
  });
  try {
    await threads();
    const to = new URLSearchParams(location.search).get('to');
    if (to && /^[a-z0-9-]+$/.test(to)) await show(to);
  } catch (e) { toast(e.message || 'Messages couldn’t be loaded.'); }
});
