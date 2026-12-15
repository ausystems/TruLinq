import '../../styles/main.css';
import '../../styles/pages/social.css';
import { boot, busy, toast } from '../main.js';
import { esc, href, relTime, portrait, seal } from '../ui.js';
import { api, ApiError } from '../api.js';
import { gate } from '../social.js';

/* Notifications, newest first, from /me/notifications. Each line says what happened in a sentence and links to where
   it can be acted on. "Mark all read" and "Clear all" go to the server; nothing is kept only in the browser. */
const $ = (s) => document.querySelector(s);
const DECIDED = { approve: 'Your verification was approved. The stamp is on your profile.', reject: 'Your verification was declined. The reason is on your dashboard.', in_review: 'A reviewer has started on your application.' };
function line(n) {
  const who = n.actor ? esc(n.actor.name) : 'Someone';
  const to = (p) => href(p);
  const [text, link] = {
    verification: [DECIDED[n.data && n.data.decision] || 'There’s news about your verification.', to('/dashboard/')],
    endorsement: [`${who} endorsed you.`, n.actor ? to(`/members/${n.actor.id}/`) : to('/dashboard/')],
    connection_request: [`${who} asked to connect.`, to('/network/')],
    connection_accepted: [`${who} accepted your connection request.`, to('/network/')],
    follow: [`${who} started following you.`, n.actor ? to(`/members/${n.actor.id}/`) : to('/network/')],
    message: [`${who} sent you a message.`, n.actor ? to(`/messages/?to=${encodeURIComponent(n.actor.id)}`) : to('/messages/')]
  }[n.kind] || ['Something happened on your account.', to('/dashboard/')];
  const face = n.actor ? portrait({ id: n.actor.id, name: n.actor.name, photo: n.actor.photo }, { size: 40 }) : `<span class="ntf__mark">${seal({ size: 'sm' })}</span>`;
  return `<li class="ntf${n.read ? '' : ' is-unread'}"><a href="${link}"><span class="ntf__face">${face}</span><span class="ntf__text">${text}</span><time>${esc(relTime(n.at))}</time></a></li>`;
}
async function load() {
  const { unread, notifications } = await api.get('/me/notifications');
  $('[data-unread]').textContent = `${unread} unread`;
  $('[data-list]').innerHTML = notifications.length ? notifications.map(line).join('')
    : `<li class="feedn__empty"><b>No activity yet.</b><p>Post an update, endorse a founder or send a connection request. Everything that happens next lands here.</p></li>`;
  $('[data-read-all]').disabled = !unread; $('[data-clear-all]').disabled = !notifications.length;
}

boot(async () => {
  if (!(await gate('/notifications/'))) return;
  $('[data-read-all]').addEventListener('click', async (e) => { const b = e.currentTarget; busy(b, true); try { await api.post('/me/notifications/read', {}); await load(); } catch (err) { toast(err instanceof ApiError ? err.message : 'That didn’t go through.'); } finally { busy(b, false); } });
  $('[data-clear-all]').addEventListener('click', async (e) => { const b = e.currentTarget; busy(b, true); try { await api.del('/me/notifications'); await load(); toast('Cleared.'); } catch (err) { toast(err instanceof ApiError ? err.message : 'That didn’t go through.'); } finally { busy(b, false); } });
  try { await load(); } catch (e) { toast(e.message || 'Notifications couldn’t be loaded.'); }
});
