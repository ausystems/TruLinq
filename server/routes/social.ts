/* Your network, messages and notifications (migration 005), as on the live product.
   Rules: connections are mutual and both members must be verified; follows are one-way and need a member profile;
   messages are private, one to one, and only between verified members; every list is the signed-in member's own.
   Message bodies are never written to the audit log. */
import type { ApiRequest, ApiResponse } from '../http.ts';
import { errors, HttpError, json } from '../http.ts';
import type { Ctx } from '../context.ts';
import type { Queryable } from '../db/client.ts';
import { audit } from '../lib/audit.ts';
import { memberBySlug, type MemberRow } from '../lib/members.ts';
import { rateLimit } from '../lib/ratelimit.ts';
import { messageSchema, respondSchema, slug as slugSchema, uuid as uuidSchema } from '../lib/validate.ts';
import { parse, requireMember, requireVerified } from './_util.ts';

/* a member as these lists show them: enough to recognise and link, nothing private */
interface BriefRow { slug: string; name: string; role: string; company: string; photo: string | null; verification_status: string }
const BRIEF = 'm.slug, m.name, m.role, m.company, m.photo, m.verification_status';
const brief = (r: BriefRow) => ({ id: r.slug, name: r.name, role: r.role, company: r.company, photo: r.photo || null, verified: r.verification_status === 'verified' });
const iso = (d: Date | string | null): string | null => (d ? new Date(d).toISOString() : null);

export async function notify(db: Queryable, memberId: string, kind: string, actorId: string | null, data: Record<string, unknown> = {}): Promise<void> {
  await db.query('insert into notifications (member_id, kind, actor_id, data) values ($1, $2, $3, $4::jsonb)', [memberId, kind, actorId, JSON.stringify(data)]);
}

async function target(ctx: Ctx, slugParam: string | undefined): Promise<MemberRow> {
  const t = await memberBySlug(ctx.db, parse(slugSchema, slugParam));
  if (!t || t.visibility !== 'public') throw errors.notFound('member_not_found', 'No member with that address.');
  return t;
}
const pairWhere = 'least(requester_id, addressee_id) = least($1::uuid, $2::uuid) and greatest(requester_id, addressee_id) = greatest($1::uuid, $2::uuid)';

/* ── Your network ─────────────────────────────────────────────────────────────────────────────────────────────── */
export async function myNetwork(_req: ApiRequest, ctx: Ctx): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  type Row = BriefRow & { id?: string; at: Date };
  const q = async (sql: string) => (await ctx.db.query<Row>(sql, [member.id])).rows;
  const incoming = await q(`select c.id, c.created_at as at, ${BRIEF} from connections c join members m on m.id = c.requester_id where c.addressee_id = $1 and c.status = 'pending' order by c.created_at desc`);
  const outgoing = await q(`select c.id, c.created_at as at, ${BRIEF} from connections c join members m on m.id = c.addressee_id where c.requester_id = $1 and c.status = 'pending' order by c.created_at desc`);
  const accepted = await q(`select c.id, c.responded_at as at, ${BRIEF} from connections c join members m on m.id = (case when c.requester_id = $1 then c.addressee_id else c.requester_id end) where (c.requester_id = $1 or c.addressee_id = $1) and c.status = 'accepted' order by c.responded_at desc`);
  const following = await q(`select f.created_at as at, ${BRIEF} from follows f join members m on m.id = f.followee_id where f.follower_id = $1 order by f.created_at desc`);
  const followers = await q(`select f.created_at as at, ${BRIEF} from follows f join members m on m.id = f.follower_id where f.followee_id = $1 order by f.created_at desc`);
  const item = (r: Row) => ({ ...(r.id ? { id: r.id } : {}), since: iso(r.at), member: brief(r) });
  return json({ incoming: incoming.map(item), outgoing: outgoing.map(item), connections: accepted.map(item), following: following.map(item), followers: followers.map(item), canConnect: member.verification_status === 'verified' });
}

/* what the signed-in member is to the member on a profile page: drives Connect, Follow and Message there */
export async function relationship(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  const t = await target(ctx, params['slug']);
  if (t.id === member.id) return json({ self: true });
  const c = (await ctx.db.query<{ id: string; requester_id: string; status: string }>(`select id, requester_id, status from connections where ${pairWhere}`, [member.id, t.id])).rows[0];
  const f = (await ctx.db.query('select 1 from follows where follower_id = $1 and followee_id = $2', [member.id, t.id])).rows.length > 0;
  const both = member.verification_status === 'verified' && t.verification_status === 'verified';
  return json({
    self: false, following: f, canConnect: both, canMessage: both,
    connection: c ? { id: c.id, state: c.status === 'accepted' ? 'connected' : c.requester_id === member.id ? 'sent' : 'received' } : null
  });
}

export async function connect(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { session, member } = requireVerified(ctx);
  const t = await target(ctx, params['slug']);
  if (t.id === member.id) throw new HttpError(400, 'self_connection', 'You cannot connect with yourself.');
  if (t.verification_status !== 'verified') throw new HttpError(409, 'not_verified', 'Connections are between verified members, and this member isn’t verified yet.');
  await rateLimit(ctx.db, `connect:user:${session.user_id}`, 40, 86400);
  const result = await ctx.db.transaction(async (tx) => {
    const c = (await tx.query<{ id: string; requester_id: string; status: string }>(`select id, requester_id, status from connections where ${pairWhere} for update`, [member.id, t.id])).rows[0];
    if (c && c.status === 'accepted') return { id: c.id, state: 'connected', changed: false };
    if (c && c.requester_id === member.id) return { id: c.id, state: 'sent', changed: false };
    if (c) { // they asked first: asking back accepts
      await tx.query(`update connections set status = 'accepted', responded_at = now() where id = $1`, [c.id]);
      await notify(tx, t.id, 'connection_accepted', member.id);
      return { id: c.id, state: 'connected', changed: true };
    }
    const row = (await tx.query<{ id: string }>('insert into connections (requester_id, addressee_id) values ($1, $2) returning id', [member.id, t.id])).rows[0]!;
    await notify(tx, t.id, 'connection_request', member.id);
    return { id: row.id, state: 'sent', changed: true };
  });
  if (result.changed) await audit(ctx.db, { action: result.state === 'connected' ? 'connection.accepted' : 'connection.requested', subjectType: 'connection', subjectId: result.id, actorUserId: session.user_id, actorMemberId: member.id, ipHash: ctx.ipHash });
  return json({ connection: { id: result.id, state: result.state } }, result.changed && result.state === 'sent' ? 201 : 200);
}

export async function respond(req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { session, member } = requireVerified(ctx);
  const id = parse(uuidSchema, params['id']);
  const input = parse(respondSchema, req.body);
  const c = (await ctx.db.query<{ id: string; requester_id: string; addressee_id: string; status: string }>('select id, requester_id, addressee_id, status from connections where id = $1', [id])).rows[0];
  if (!c || c.addressee_id !== member.id) throw errors.notFound('request_not_found', 'No such request.');
  if (c.status !== 'pending') throw new HttpError(409, 'request_closed', 'That request has already been answered.');
  await ctx.db.transaction(async (tx) => {
    if (input.action === 'accept') {
      await tx.query(`update connections set status = 'accepted', responded_at = now() where id = $1`, [id]);
      await notify(tx, c.requester_id, 'connection_accepted', member.id);
    } else {
      await tx.query('delete from connections where id = $1', [id]); // declined quietly: the other member is not told
    }
    await tx.query(`delete from notifications where member_id = $1 and actor_id = $2 and kind = 'connection_request'`, [member.id, c.requester_id]);
  });
  await audit(ctx.db, { action: input.action === 'accept' ? 'connection.accepted' : 'connection.declined', subjectType: 'connection', subjectId: id, actorUserId: session.user_id, actorMemberId: member.id, ipHash: ctx.ipHash });
  return json({ connection: { id, state: input.action === 'accept' ? 'connected' : 'declined' } });
}

/* either member can end a connection; the one who asked can withdraw a request */
export async function removeConnection(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { session, member } = requireMember(ctx);
  const id = parse(uuidSchema, params['id']);
  const c = (await ctx.db.query<{ requester_id: string; addressee_id: string; status: string }>('select requester_id, addressee_id, status from connections where id = $1', [id])).rows[0];
  const mine = c && (c.requester_id === member.id || (c.addressee_id === member.id && c.status === 'accepted'));
  if (!c || !mine) throw errors.notFound('connection_not_found', 'No such connection.');
  await ctx.db.query('delete from connections where id = $1', [id]);
  await audit(ctx.db, { action: c.status === 'accepted' ? 'connection.removed' : 'connection.withdrawn', subjectType: 'connection', subjectId: id, actorUserId: session.user_id, actorMemberId: member.id, ipHash: ctx.ipHash });
  return json({ ok: true });
}

export async function follow(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { session, member } = requireMember(ctx);
  const t = await target(ctx, params['slug']);
  if (t.id === member.id) throw new HttpError(400, 'self_follow', 'You cannot follow yourself.');
  await rateLimit(ctx.db, `follow:user:${session.user_id}`, 200, 86400);
  const added = await ctx.db.transaction(async (tx) => {
    const r = await tx.query('insert into follows (follower_id, followee_id) values ($1, $2) on conflict do nothing returning follower_id', [member.id, t.id]);
    if (!r.rows.length) return false;
    await tx.query('update members set followers = followers + 1 where id = $1', [t.id]);
    await tx.query('update members set following = following + 1 where id = $1', [member.id]);
    await notify(tx, t.id, 'follow', member.id);
    return true;
  });
  return json({ following: true }, added ? 201 : 200);
}

export async function unfollow(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  const t = await target(ctx, params['slug']);
  await ctx.db.transaction(async (tx) => {
    const r = await tx.query('delete from follows where follower_id = $1 and followee_id = $2 returning follower_id', [member.id, t.id]);
    if (!r.rows.length) return;
    await tx.query('update members set followers = greatest(0, followers - 1) where id = $1', [t.id]);
    await tx.query('update members set following = greatest(0, following - 1) where id = $1', [member.id]);
  });
  return json({ following: false });
}

/* ── Messages ─────────────────────────────────────────────────────────────────────────────────────────────────── */
export async function conversations(_req: ApiRequest, ctx: Ctx): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  const { rows } = await ctx.db.query<BriefRow & { body: string; created_at: Date; sender_id: string; unread: number }>(
    `with mine as (
       select case when sender_id = $1 then recipient_id else sender_id end as other_id, body, created_at, sender_id, recipient_id, read_at
         from direct_messages where sender_id = $1 or recipient_id = $1
     ), last as (
       select distinct on (other_id) other_id, body, created_at, sender_id from mine order by other_id, created_at desc
     ), unread as (
       select other_id, count(*)::int as n from mine where recipient_id = $1 and read_at is null group by other_id
     )
     select l.body, l.created_at, l.sender_id, coalesce(u.n, 0) as unread, ${BRIEF}
       from last l join members m on m.id = l.other_id left join unread u on u.other_id = l.other_id
      order by l.created_at desc limit 100`, [member.id]);
  return json({ conversations: rows.map((r) => ({ with: brief(r), last: { body: r.body, at: iso(r.created_at), fromMe: r.sender_id === member.id }, unread: Number(r.unread) })), canMessage: member.verification_status === 'verified' });
}

export async function thread(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  const t = await target(ctx, params['slug']);
  const { rows } = await ctx.db.query<{ id: string; sender_id: string; body: string; created_at: Date; read_at: Date | null }>(
    'select id, sender_id, body, created_at, read_at from direct_messages where (sender_id = $1 and recipient_id = $2) or (sender_id = $2 and recipient_id = $1) order by created_at asc limit 500', [member.id, t.id]);
  return json({
    with: brief(t), canSend: member.verification_status === 'verified' && t.verification_status === 'verified' && t.id !== member.id,
    messages: rows.map((r) => ({ id: r.id, body: r.body, at: iso(r.created_at), fromMe: r.sender_id === member.id, read: !!r.read_at }))
  });
}

/* reading a thread is a separate POST, so a page on another site can never mark messages read */
export async function markThreadRead(_req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  const t = await target(ctx, params['slug']);
  await ctx.db.query('update direct_messages set read_at = now() where recipient_id = $1 and sender_id = $2 and read_at is null', [member.id, t.id]);
  await ctx.db.query(`update notifications set read_at = now() where member_id = $1 and actor_id = $2 and kind = 'message' and read_at is null`, [member.id, t.id]);
  return json({ ok: true });
}

export async function sendMessage(req: ApiRequest, ctx: Ctx, params: Record<string, string>): Promise<ApiResponse> {
  const { session, member } = requireVerified(ctx);
  const t = await target(ctx, params['slug']);
  if (t.id === member.id) throw new HttpError(400, 'self_message', 'You cannot message yourself.');
  if (t.verification_status !== 'verified') throw new HttpError(409, 'not_verified', 'Messages are between verified members, and this member isn’t verified yet.');
  await rateLimit(ctx.db, `dm:user:${session.user_id}`, 60, 3600);
  const input = parse(messageSchema, req.body);
  const row = await ctx.db.transaction(async (tx) => {
    const m = (await tx.query<{ id: string; created_at: Date }>('insert into direct_messages (sender_id, recipient_id, body) values ($1, $2, $3) returning id, created_at', [member.id, t.id, input.body])).rows[0]!;
    /* one unread line per sender, however many messages arrive before it is read */
    await tx.query(`delete from notifications where member_id = $1 and actor_id = $2 and kind = 'message' and read_at is null`, [t.id, member.id]);
    await notify(tx, t.id, 'message', member.id);
    return m;
  });
  return json({ message: { id: row.id, body: input.body, at: iso(row.created_at), fromMe: true, read: false } }, 201);
}

/* ── Notifications ────────────────────────────────────────────────────────────────────────────────────────────── */
export async function myNotifications(_req: ApiRequest, ctx: Ctx): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  const { rows } = await ctx.db.query<Partial<BriefRow> & { id: string; kind: string; data: Record<string, unknown>; created_at: Date; read_at: Date | null }>(
    `select n.id, n.kind, n.data, n.created_at, n.read_at, ${BRIEF}
       from notifications n left join members m on m.id = n.actor_id
      where n.member_id = $1 order by n.created_at desc limit 100`, [member.id]);
  const unread = (await ctx.db.query<{ n: number }>('select count(*)::int as n from notifications where member_id = $1 and read_at is null', [member.id])).rows[0]?.n ?? 0;
  return json({
    unread: Number(unread),
    notifications: rows.map((r) => ({ id: r.id, kind: r.kind, data: r.data || {}, at: iso(r.created_at), read: !!r.read_at, actor: r.slug ? brief(r as BriefRow) : null }))
  });
}
export async function readNotifications(_req: ApiRequest, ctx: Ctx): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  await ctx.db.query('update notifications set read_at = now() where member_id = $1 and read_at is null', [member.id]);
  return json({ ok: true });
}
export async function clearNotifications(_req: ApiRequest, ctx: Ctx): Promise<ApiResponse> {
  const { member } = requireMember(ctx);
  await ctx.db.query('delete from notifications where member_id = $1', [member.id]);
  return json({ ok: true });
}
