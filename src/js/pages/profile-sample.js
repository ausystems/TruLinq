import '../../styles/main.css';
import '../../styles/pages/profile-sample.css';
import { boot, stamp, reduced, whenVisible } from '../main.js';
import { idCard, esc, href, scoreOf, gradeOf, fmtDate, isVerified } from '../ui.js';
import { gaugeHTML, runGauge } from '../gauge.js';
import { loadMember } from '../data.js';

/* A live profile, explained. The member is real (Tyler Shirakawa, the founder) and everything shown is read from his
   public record as the page loads: the API when it answers, the published roster when it does not. The seal on the
   card is pressed once the card is on screen, the way it was issued. */
const SLUG = 'tyler-shirakawa';
const set = (k, v) => { const el = document.querySelector(`[data-ps="${k}"]`); if (el) el.textContent = v; };

async function build() {
  const data = await loadMember(SLUG);
  const card = document.querySelector('[data-ps-card]');
  if (!data || !data.member) { card.innerHTML = '<p class="anat__loading">This profile couldn’t be loaded just now. Try again in a moment.</p>'; return; }
  const m = data.member, verified = isVerified(m);
  const score = m.score ?? scoreOf(m.factors), g = gradeOf(score);
  card.innerHTML = idCard(m, { link: false, stamp: 'manual', sealSize: 'md', photoSize: 112, cls: 'idcard--object paper anat__idcard' });
  set('stamp', verified ? `Verified on ${fmtDate(m.verifiedOn)}` : 'Not verified');
  set('score', `${score} · ${g.grade} ${g.band}`);
  set('business', [m.company, m.role].filter(Boolean).join(' · ') || 'Not given');
  set('place', [m.city, m.region].filter(Boolean).join(', ') || m.country || 'Not given');
  set('joined', m.joined ? fmtDate(m.joined) : 'Not given');
  document.querySelector('[data-ps-link]').href = href(`/members/${m.id}/`);
  document.querySelector('[data-ps-link] span').textContent = `Open ${esc(m.first || m.name)}’s full profile`;
  const mount = document.querySelector('[data-ps-gauge]');
  mount.innerHTML = gaugeHTML({ caption: [m.name, m.company].filter(Boolean).join(' · ') });
  runGauge(mount.querySelector('[data-gauge-root]'), m.factors, { trigger: mount });
  const seal = card.querySelector('.seal[data-manual]');
  if (seal) { if (reduced) seal.classList.add('is-stamped'); else whenVisible(card, () => stamp(seal, { delay: .7 })); }
}

boot(build);
