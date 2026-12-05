/* Shared by Your network, Messages and Notifications: the sign-in gate and how a member is shown in their lists.
   These pages only ever show the signed-in member's own data from the API; with no backend they say so plainly and
   show nothing, never a sample person (real people only). */
import { href, esc, portrait, seal } from './ui.js';
import { loadSession } from './data.js';

export async function gate(path) {
  const s = await loadSession();
  if (s.offline) { document.querySelectorAll('[data-offline]').forEach((el) => (el.hidden = false)); return null; }
  if (!s.user) { location.replace(href(`/auth/?next=${encodeURIComponent(href(path))}`)); return null; }
  document.querySelectorAll('[data-signed-in]').forEach((el) => (el.hidden = false));
  return s;
}

/* a member in a list: face, name with the seal when verified, role, linking to their profile */
export function personHTML(m, { meta = '' } = {}) {
  const role = [m.role, m.company].filter(Boolean).join(' · ');
  return `<a class="person" href="${href(`/members/${encodeURIComponent(m.id)}/`)}">
    <span class="person__face">${portrait({ id: m.id, name: m.name, photo: m.photo }, { size: 48 })}${m.verified ? seal({ size: 'xs' }) : ''}</span>
    <span class="person__text"><b>${esc(m.name)}</b><span>${esc(meta || role || (m.verified ? 'Trulinq Verified' : 'Not verified yet'))}</span></span>
  </a>`;
}
