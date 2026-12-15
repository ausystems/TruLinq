/* The Trulinq Score engine, the server-side source of truth for the number the site shows.
   Factors follow the live product's own score card (trulinqid.com, read 2026-12-04): identity & business verification
   45 (verified 45, application pending 12, no application 4, revoked 0), profile completeness 20 (eight details: name,
   business, role, industry, country, city, bio, photo; each counts once it has more than one character), web presence
   15, account history 10 (full after 24 months on Trulinq), standing since verification 10 (full after 12 months with
   the stamp). Months are the live product's 30.44 days. total = 300 + 5.5 × sum, so 300..850.
   One deliberate difference: the live card gives 15 for an https website and 9 for http. Websites are stored here
   without their scheme, so 15 means a reviewer confirmed the site and 10 means it is linked but not confirmed.
   Members imported with the live product's factors keep them ("seed"); everyone else is computed from trusted records
   only ("engine"), never from anything a browser sends. */
import type { Queryable } from '../db/client.ts';

export interface Factors { identity: number; profile: number; web: number; history: number; standing: number }
export const totalOf = (f: Factors): number => Math.round(300 + 5.5 * (f.identity + f.profile + f.web + f.history + f.standing));
/* Grades exactly as the live product sets them (trulinqid.com's score card, read 2026-12-04): from the factor points
   (score = 300 + 5.5 × points), AAA at 90 points and up, AA 78, A 65, B 50, C 32, else D. In score terms 795, 729, 658,
   575 and 476. src/js/ui.js holds the browser copy; tests/backend.test.ts pins both to these cut-offs. */
export const GRADES: ReadonlyArray<{ min: number; grade: string; band: string }> = [
  { min: 90, grade: 'AAA', band: 'Exceptional' }, { min: 78, grade: 'AA', band: 'Excellent' }, { min: 65, grade: 'A', band: 'Strong' },
  { min: 50, grade: 'B', band: 'Fair' }, { min: 32, grade: 'C', band: 'Limited' }, { min: -Infinity, grade: 'D', band: 'Unestablished' }
];
export function gradeOf(score: number): { grade: string; band: string } {
  const points = (score - 300) / 5.5 + 1e-9; // the small allowance keeps 729 (exactly 78 points) in AA despite float error
  const g = GRADES.find((x) => points >= x.min) ?? { grade: 'D', band: 'Unestablished' };
  return { grade: g.grade, band: g.band };
}

export interface ScoreInput {
  verification_status: string; verified_on: Date | string | null; joined_on: Date | string;
  name?: string; company?: string; role?: string; country?: string;
  photo: string | null; bio: string; industry: string; city: string; website: string; website_verified: boolean; founded?: number | null; offers?: string; looking?: string;
}
const MONTH = 2630016e3; // the live product's month, 30.44 days
const monthsBetween = (from: Date, to: Date): number => Math.max(0, (to.getTime() - from.getTime()) / MONTH);
const filled = (v: unknown): boolean => typeof v === 'string' && v.trim().length > 1;
const asDate = (d: Date | string | null): Date | null => (d ? (d instanceof Date ? d : new Date(String(d).slice(0, 10) + 'T12:00:00Z')) : null);

export function computeFactors(m: ScoreInput, now = new Date()): Factors {
  const status = m.verification_status;
  const verifiedOn = asDate(m.verified_on);
  const verified = status === 'verified' && !!verifiedOn;
  const details = [m.name, m.company, m.role, m.industry, m.country, m.city, m.bio, m.photo].filter(filled).length;
  const joined = asDate(m.joined_on) ?? now;
  return {
    identity: verified ? 45 : status === 'pending' ? 12 : status === 'revoked' ? 0 : 4,
    profile: Math.round((details / 8) * 20),
    web: m.website ? (m.website_verified ? 15 : 10) : 0,
    history: Math.min(10, Math.round((Math.min(monthsBetween(joined, now), 24) / 24) * 10)),
    standing: verified && verifiedOn ? Math.min(10, Math.round((Math.min(monthsBetween(verifiedOn, now), 12) / 12) * 10)) : 0
  };
}

/** Recompute and store an engine-sourced score. Seeded and manual rows are left as they are. */
export async function refreshScore(db: Queryable, memberId: string, now = new Date()): Promise<Factors | null> {
  const { rows } = await db.query<ScoreInput & { source: string | null }>(
    `select m.verification_status, m.verified_on, m.joined_on, m.name, m.company, m.role, m.country, m.photo, m.bio, m.industry, m.city, m.website, m.website_verified, m.founded, m.offers, m.looking, s.source
       from members m left join member_scores s on s.member_id = m.id where m.id = $1`, [memberId]);
  const m = rows[0];
  if (!m || (m.source && m.source !== 'engine')) return null;
  const f = computeFactors(m, now);
  await db.query(
    `insert into member_scores (member_id, identity, profile, web, history, standing, total, source, computed_at)
     values ($1, $2, $3, $4, $5, $6, $7, 'engine', now())
     on conflict (member_id) do update set identity = excluded.identity, profile = excluded.profile, web = excluded.web,
       history = excluded.history, standing = excluded.standing, total = excluded.total, computed_at = now()
     where member_scores.source = 'engine'`, [memberId, f.identity, f.profile, f.web, f.history, f.standing, totalOf(f)]);
  return f;
}
