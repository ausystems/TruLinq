import '../../styles/main.css';
import '../../styles/pages/invite.css';
import { boot, stamp, busy, setInvalid, clearOnEdit, hydrateSeals, initImages } from '../main.js';
import { api, ApiError } from '../api.js';
import { idCard } from '../ui.js';
import { loadMembers, loadStats } from '../data.js';
import { FEATURED } from '../../data/editorial.js';
import { SITE } from '../../data/site.js';

/* Request an invitation: the door for a visitor without a code. The slip is a short letter to the support desk, sent
   through the same endpoint as the contact page (it files the message and emails it on), so nothing new is stored and
   nothing is promised that the desk does not already do. */
const $ = (s) => document.querySelector(s);
const websiteOK = (v) => !v.trim() || /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(v.trim());
const letter = ({ business, website, about }) => ['Invitation request', `Business: ${business}`, website && `Website: ${website}`, about && `\n${about}`].filter(Boolean).join('\n');
/* the same request as an email in the visitor's own mail app: the way through when the site cannot deliver it */
const mailto = (f) => `mailto:${SITE.email.support}?subject=${encodeURIComponent(`Invitation request: ${f.business}`)}&body=${encodeURIComponent(`${letter(f)}\n\n${f.name}\n${f.email}`)}`;

async function who() {
  const [{ members, byId }, stats] = await Promise.all([loadMembers(), loadStats().catch(() => null)]);
  const cards = FEATURED.auth.map((id) => byId[id]).filter(Boolean);
  const stack = $('[data-stack]');
  stack.innerHTML = (cards.length ? cards : members.slice(0, 3)).map((m) => idCard(m)).join('');
  hydrateSeals(stack); initImages(stack);
  if (stats) ['people', 'verified', 'revoked'].forEach((k) => { const el = $(`[data-stat="${k}"]`); if (el && stats[k] != null) el.textContent = stats[k]; });
}

function build() {
  const form = $('[data-request]'), sealed = $('[data-sealed]'), error = $('[data-request-error]');
  const name = $('#i-name'), email = $('#i-email'), biz = $('#i-biz'), site = $('#i-site'), about = $('#i-about');
  const submit = form.querySelector('button[type=submit]'), copy = form.querySelector('[name=copy]');
  clearOnEdit(form);
  form.addEventListener('input', () => { error.hidden = true; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const checks = [[name, name.value.trim().length < 2], [email, !email.value.trim() || !email.validity.valid], [biz, biz.value.trim().length < 2], [site, !websiteOK(site.value)]];
    checks.forEach(([el, bad]) => setInvalid(el, bad));
    const first = checks.find(([, bad]) => bad);
    if (first) { first[0].focus(); return; }
    const filled = { name: name.value.trim(), email: email.value.trim(), business: biz.value.trim(), website: site.value.trim(), about: about.value.trim() };
    busy(submit, true);
    let r;
    try {
      r = await api.post('/contact', { topic: 'support', name: filled.name, email: filled.email, copy: copy.checked, message: letter(filled) });
    } catch (err) {
      /* the slip stays exactly as written, and the same words can go by email instead */
      error.textContent = '';
      if (err instanceof ApiError && err.status !== 0 && err.status !== 503) error.textContent = err.message;
      else {
        error.append('Your request couldn’t be sent from this page right now. It’s still here, so you can try again, or ');
        const a = Object.assign(document.createElement('a'), { className: 'link', href: mailto(filled), textContent: 'send it by email' });
        error.append(a, '.');
      }
      error.hidden = false;
      return;
    } finally { busy(submit, false); }
    /* Said as it is: when the site's own email isn't connected the request is saved, not sent, so the heading says so
       and the first button sends the same words from the visitor's own mail app. */
    if (!r.delivered) {
      sealed.querySelector('[data-sealed-title]').textContent = 'Saved for the team.';
      sealed.querySelector('[data-sealed-next]').textContent = 'Email delivery isn’t connected on this site yet. To be sure a person sees it today, send the same request by email too.';
      const mail = sealed.querySelector('[data-sealed-mail]'), browse = sealed.querySelector('[data-sealed-browse]');
      mail.href = mailto(filled); mail.hidden = false;
      browse.classList.replace('btn--primary', 'btn--ghost');
    }
    const rows = [
      ['To', r.to], ['From', filled.email], ['Reference', r.reference],
      ['Delivery', r.delivered ? 'Delivered to the team' : 'Saved for the team; email delivery isn’t connected yet'],
      ['Your copy', copy.checked ? (r.delivered ? 'Sent to you' : 'Not sent; email isn’t connected yet') : 'Not requested']
    ];
    const ledger = sealed.querySelector('[data-sealed-ledger]');
    ledger.innerHTML = rows.map(() => '<li class="ledger__row"><span></span><i></i><b></b></li>').join('');
    ledger.querySelectorAll('.ledger__row').forEach((li, i) => { li.querySelector('span').textContent = rows[i][0]; li.querySelector('b').textContent = rows[i][1]; });
    form.hidden = true; sealed.hidden = false; sealed.focus({ preventScroll: true });
    const top = sealed.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * .5) sealed.scrollIntoView({ block: 'center' });
    stamp(sealed.querySelector('.seal'), { delay: .2, rotate: -8 });
  });
  who().catch(() => {});
}

boot(build);
