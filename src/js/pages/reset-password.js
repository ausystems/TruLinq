import '../../styles/main.css';
import '../../styles/pages/auth.css';
import '../../styles/pages/reset-password.css';
import { boot, busy, go, setInvalid, clearOnEdit, toast } from '../main.js';
import { href } from '../ui.js';
import { api, ApiError, isBackendUnavailable } from '../api.js';
import { SITE } from '../../data/site.js';

/* Set a new password. With ?token= (the link in the reset email; ?reset= from older emails also works) the reader
   chooses the new password and is signed in; without one they ask for a link. Both talk to the real endpoints
   (server/routes/auth.ts), which never say whether an email has an account and report honestly when no email can
   be sent from this deployment. */
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const token = params.get('token') || params.get('reset') || '';

function formError(form, msg) { const el = form.querySelector('.form-error'); el.textContent = msg; el.hidden = !msg; }
function explain(form, err, fields = {}) {
  if (err instanceof ApiError && err.status === 400 && err.details && err.details.issues) {
    const issue = err.details.issues[0], field = fields[issue && issue.path];
    if (field) { setInvalid(field, true, issue.message); field.focus(); return; }
  }
  if (err instanceof ApiError && err.status === 429) { formError(form, 'Too many tries from here. Wait a few minutes and try again.'); return; }
  if (isBackendUnavailable(err)) { formError(form, `Accounts aren’t connected on this deployment yet. Write to ${SITE.email.support} and a person will help.`); return; }
  formError(form, (err && err.message) || 'Something went wrong. Try again in a moment.');
}

function setForm() {
  const form = $('[data-form="set"]'), pw = $('#rp-pass');
  form.hidden = false; $('[data-form="ask"]').hidden = true;
  document.title = 'Set a new password · Trulinq';
  clearOnEdit(form);
  const reveal = form.querySelector('[data-reveal]');
  reveal.addEventListener('click', () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; reveal.querySelector('[data-reveal-word]').textContent = show ? 'Hide' : 'Show'; pw.focus(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError(form, '');
    if (pw.value.length < 10) { setInvalid(pw, true, 'Use at least 10 characters.'); pw.focus(); return; }
    const btn = form.querySelector('button[type=submit]');
    busy(btn, true);
    try {
      await api.post('/auth/password-reset/confirm', { token, password: pw.value });
      toast('Password updated. You’re signed in.');
      go(href('/dashboard/'));
    } catch (err) {
      busy(btn, false);
      if (err instanceof ApiError && err.code === 'invalid_token') { formError(form, 'This reset link has expired or was already used. Ask for a new one below.'); askForm(true); return; }
      explain(form, err, { password: pw });
    }
  });
  pw.focus();
}

function askForm(alsoShow = false) {
  const form = $('[data-form="ask"]'), em = $('#rp-email'), sent = form.querySelector('[data-sent]');
  if (alsoShow) form.hidden = false;
  if (form.dataset.ready) return;
  form.dataset.ready = '1';
  clearOnEdit(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError(form, ''); sent.hidden = true;
    if (!em.value.trim() || !em.validity.valid) { setInvalid(em, true, 'Enter the email on your account.'); em.focus(); return; }
    const btn = form.querySelector('button[type=submit]');
    busy(btn, true);
    try {
      const r = await api.post('/auth/password-reset/request', { email: em.value.trim() });
      sent.textContent = r.delivered
        ? `If an account uses ${em.value.trim()}, a reset link is on its way. It works once, for an hour.`
        : `Reset emails aren’t connected on this deployment yet. Write to ${SITE.email.support} and a person will help.`;
      sent.hidden = false;
    } catch (err) { explain(form, err, { email: em }); }
    finally { busy(btn, false); }
  });
}

boot(() => { if (token) setForm(); askForm(); });
