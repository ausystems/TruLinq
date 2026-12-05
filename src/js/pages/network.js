import '../../styles/main.css';
import '../../styles/pages/social.css';
import { boot, busy, toast, stamp, reduced } from '../main.js';
import { esc, href, fmtDate } from '../ui.js';
import { api, ApiError } from '../api.js';
import { gate, personHTML } from '../social.js';

/* Your network: requests to you, requests you sent, connections, following and followers, from /me/network.
   Accepting presses the seal on the new connection before it joins the list. */
const $ = (s, r = document) => r.querySelector(s);
const EMPTY = {
  incoming: 'No pending requests.',
  outgoing: 'Nothing pending.',
  connections: `No connections yet. <a class="link" href="${href('/directory/')}">Browse the directory</a>.`,
  following: 'Not following anyone yet.',
  followers: 'No followers yet.'
};
let data = null;

const since = (iso) => (iso ? `Since ${fmtDate(String(iso).slice(0, 10))}` : '');
function itemHTML(kind, x) {
  const actions = {
    incoming: `<button class="btn btn--primary btn--sm" type="button" data-act="accept"><span>Accept</span></button><button class="btn btn--ghost btn--sm" type="button" data-act="decline"><span>Decline</span></button>`,
    outgoing: `<button class="btn btn--ghost btn--sm" type="button" data-act="withdraw"><span>Withdraw</span></button>`,
    connections: `<a class="btn btn--ghost btn--sm" href="${href(`/messages/?to=${encodeURIComponent(x.member.id)}`)}"><span>Message</span></a><button class="netrow__quiet" type="button" data-act="remove">Remove</button>`,
    following: `<button class="netrow__quiet" type="button" data-act="unfollow">Unfollow</button>`,
    followers: ''
  }[kind];
  return `<li class="netrow" data-id="${esc(x.id || '')}" data-slug="${esc(x.member.id)}">${personHTML(x.member, { meta: kind === 'connections' ? since(x.since) : '' })}<span class="netrow__acts">${actions}</span><span class="seal seal--sm netrow__seal" data-manual aria-hidden="true"></span></li>`;
}
function paint() {
  ['incoming', 'outgoing', 'connections', 'following', 'followers'].forEach((k) => {
    const list = $(`[data-list="${k}"]`), items = data[k] || [];
    list.innerHTML = items.length ? items.map((x) => itemHTML(k, x)).join('') : `<li class="netempty">${EMPTY[k]}</li>`;
    $(`[data-c="${k}"]`).textContent = `(${items.length})`;
    const n = $(`[data-n="${k}"]`); if (n) n.textContent = items.length;
  });
}
async function load() { data = await api.get('/me/network'); paint(); }

async function act(btn) {
  const row = btn.closest('.netrow'), what = btn.dataset.act, id = row.dataset.id, slug = row.dataset.slug;
  busy(btn, true);
  try {
    if (what === 'accept' || what === 'decline') await api.post(`/me/connections/${encodeURIComponent(id)}/respond`, { action: what });
    else if (what === 'withdraw' || what === 'remove') await api.del(`/me/connections/${encodeURIComponent(id)}`);
    else if (what === 'unfollow') await api.del(`/members/${encodeURIComponent(slug)}/follow`);
    if (what === 'accept') {
      const s = $('.netrow__seal', row);
      if (reduced) s.classList.add('is-stamped'); else stamp(s);
      toast('Connected. You can message each other now.');
      setTimeout(load, reduced ? 0 : 900);
    } else {
      toast({ decline: 'Declined. They won’t be told.', withdraw: 'Request withdrawn.', remove: 'Connection removed.', unfollow: 'Unfollowed.' }[what]);
      load();
    }
  } catch (e) { busy(btn, false); toast(e instanceof ApiError ? e.message : 'That didn’t go through. Try again.'); }
}

boot(async () => {
  if (!(await gate('/network/'))) return;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) act(b); });
  try { await load(); } catch (e) { toast(e.message || 'Your network couldn’t be loaded.'); }
});
