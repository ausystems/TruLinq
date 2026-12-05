/* Your network, messages and notifications (migration 005, server/routes/social.ts). */
import { describe, it, expect, beforeAll } from 'vitest';
import { createHarness, signup, type Harness } from './helpers.ts';

let h: Harness, a: string, b: string, c: string, admin: string;
const application = (name: string) => ({
  identity: { first: name, last: 'Tester', dob: '1988-03-03', country: 'United States', idType: 'Passport' },
  business: { name: `${name} LLC`, registration: 'HI-555-000', registeredIn: 'Hawaiʻi', website: `${name.toLowerCase()}.example`, industry: 'Technology', role: 'Founder', authorised: true },
  terms: true
});
/* verified the only way a member can be: an application, then an admin's decision */
async function verify(cookie: string, name: string) {
  expect((await h.call('POST', '/me/verification', { cookie, body: application(name) })).status).toBe(201);
  const queue = await h.call('GET', '/admin/verification', { cookie: admin });
  const req = queue.body.requests.find((r: { member: { name: string } }) => r.member.name.startsWith(name));
  expect((await h.call('POST', `/admin/verification/${req.id}/decision`, { cookie: admin, body: { decision: 'approve' } })).status).toBe(200);
}

beforeAll(async () => {
  h = await createHarness();
  admin = (await signup(h, 'admin@trulinq.test', 'Admin Person')).cookie!;
  a = (await signup(h, 'ann@example.com', 'Ann Able')).cookie!;
  b = (await signup(h, 'ben@example.com', 'Ben Bright')).cookie!;
  c = (await signup(h, 'cal@example.com', 'Cal Cole')).cookie!;
  await verify(a, 'Ann');
  await verify(b, 'Ben');
});

describe('connections', () => {
  let id: string;
  it('need both members verified', async () => {
    expect((await h.call('POST', '/members/ann-able/connect', { cookie: c })).status).toBe(403);
    const r = await h.call('POST', '/members/cal-cole/connect', { cookie: a });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('not_verified');
    expect((await h.call('POST', '/members/ann-able/connect', { cookie: a })).status).toBe(400);
  });
  it('are asked once, shown to both sides, and accepted by the other member', async () => {
    const ask = await h.call('POST', '/members/ben-bright/connect', { cookie: a });
    expect(ask.status).toBe(201);
    expect(ask.body.connection.state).toBe('sent');
    id = ask.body.connection.id;
    expect((await h.call('POST', '/members/ben-bright/connect', { cookie: a })).body.connection).toEqual({ id, state: 'sent' });
    expect((await h.db.query('select 1 from connections')).rowCount).toBe(1);
    const theirs = await h.call('GET', '/me/network', { cookie: b });
    expect(theirs.body.incoming.map((x: { member: { id: string } }) => x.member.id)).toEqual(['ann-able']);
    expect((await h.call('GET', '/me/network', { cookie: a })).body.outgoing[0].member.id).toBe('ben-bright');
    expect((await h.call('GET', '/members/ann-able/relationship', { cookie: b })).body.connection.state).toBe('received');
    const note = (await h.call('GET', '/me/notifications', { cookie: b })).body.notifications.find((n: { kind: string }) => n.kind === 'connection_request');
    expect(note.actor.id).toBe('ann-able');
    expect((await h.call('POST', `/me/connections/${id}/respond`, { cookie: c, body: { action: 'accept' } })).status).toBe(403);
    expect((await h.call('POST', `/me/connections/${id}/respond`, { cookie: a, body: { action: 'accept' } })).status).toBe(404);
    const ok = await h.call('POST', `/me/connections/${id}/respond`, { cookie: b, body: { action: 'accept' } });
    expect(ok.body.connection.state).toBe('connected');
    expect((await h.call('POST', `/me/connections/${id}/respond`, { cookie: b, body: { action: 'accept' } })).status).toBe(409);
    const mine = await h.call('GET', '/me/network', { cookie: a });
    expect([mine.body.connections.length, mine.body.outgoing.length, mine.body.incoming.length]).toEqual([1, 0, 0]);
    expect((await h.call('GET', '/me/notifications', { cookie: a })).body.notifications.some((n: { kind: string; actor: { id: string } }) => n.kind === 'connection_accepted' && n.actor.id === 'ben-bright')).toBe(true);
  });
  it('can be ended by either member, and by no one else', async () => {
    expect((await h.call('DELETE', `/me/connections/${id}`, { cookie: c })).status).toBe(404);
    expect((await h.call('DELETE', `/me/connections/${id}`, { cookie: b })).status).toBe(200);
    expect((await h.call('GET', '/me/network', { cookie: a })).body.connections.length).toBe(0);
  });
});

describe('follows', () => {
  const followers = async (slug: string) => (await h.call('GET', `/members/${slug}`)).body.member.followers;
  it('are one-way, counted once, and undone cleanly', async () => {
    const before = await followers('ann-able');
    expect((await h.call('POST', '/members/ann-able/follow', { cookie: c })).status).toBe(201);
    expect((await h.call('POST', '/members/ann-able/follow', { cookie: c })).status).toBe(200);
    expect(await followers('ann-able')).toBe(before + 1);
    expect((await h.call('GET', '/me/network', { cookie: a })).body.followers[0].member.id).toBe('cal-cole');
    expect((await h.call('GET', '/me/network', { cookie: c })).body.following[0].member.id).toBe('ann-able');
    expect((await h.call('GET', '/me/network', { cookie: a })).body.following.length).toBe(0);
    expect((await h.call('DELETE', '/members/ann-able/follow', { cookie: c })).body.following).toBe(false);
    expect(await followers('ann-able')).toBe(before);
    expect((await h.call('POST', '/members/cal-cole/follow', { cookie: c })).status).toBe(400);
  });
});

describe('messages', () => {
  it('go only between verified members and stay between the two of them', async () => {
    expect((await h.call('POST', '/me/conversations/ben-bright', { cookie: a, body: { body: 'Hello Ben, Ann here.' } })).status).toBe(201);
    expect((await h.call('POST', '/me/conversations/ben-bright', { cookie: a, body: { body: 'One more thing.' } })).status).toBe(201);
    expect((await h.call('POST', '/me/conversations/ann-able', { cookie: c, body: { body: 'Hi' } })).status).toBe(403);
    expect((await h.call('POST', '/me/conversations/cal-cole', { cookie: a, body: { body: 'Hi' } })).body.error.code).toBe('not_verified');
    expect((await h.call('POST', '/me/conversations/ben-bright', { cookie: a, body: { body: '   ' } })).status).toBe(400);
    expect((await h.call('POST', '/me/conversations/ben-bright', { cookie: a, body: { body: 'x' }, csrf: false })).status).toBe(403);
    const list = await h.call('GET', '/me/conversations', { cookie: b });
    expect(list.body.conversations).toHaveLength(1);
    expect(list.body.conversations[0]).toMatchObject({ with: { id: 'ann-able' }, last: { body: 'One more thing.', fromMe: false }, unread: 2 });
    expect((await h.call('GET', '/me/conversations', { cookie: c })).body.conversations).toHaveLength(0);
    expect((await h.call('GET', '/me/conversations/ann-able', { cookie: c })).body.messages).toHaveLength(0);
    const notes = (await h.call('GET', '/me/notifications', { cookie: b })).body.notifications.filter((n: { kind: string }) => n.kind === 'message');
    expect(notes).toHaveLength(1);
    expect((await h.call('POST', '/me/conversations/ann-able/read', { cookie: b })).status).toBe(200);
    expect((await h.call('GET', '/me/conversations', { cookie: b })).body.conversations[0].unread).toBe(0);
    const theirs = await h.call('GET', '/me/conversations/ben-bright', { cookie: a });
    expect(theirs.body.messages.map((m: { fromMe: boolean; read: boolean }) => [m.fromMe, m.read])).toEqual([[true, true], [true, true]]);
    expect(theirs.body.canSend).toBe(true);
    expect((await h.db.query(`select 1 from audit_events where data::text like '%Hello Ben%'`)).rowCount).toBe(0);
  });
});

describe('notifications', () => {
  it('record the verification decision, then read and clear on request', async () => {
    expect((await h.call('GET', '/me/notifications')).status).toBe(401);
    const mine = await h.call('GET', '/me/notifications', { cookie: a });
    expect(mine.body.notifications.some((n: { kind: string; data: { decision: string } }) => n.kind === 'verification' && n.data.decision === 'approve')).toBe(true);
    expect(mine.body.unread).toBeGreaterThan(0);
    expect((await h.call('POST', '/me/notifications/read', { cookie: a })).status).toBe(200);
    expect((await h.call('GET', '/me/notifications', { cookie: a })).body.unread).toBe(0);
    expect((await h.call('DELETE', '/me/notifications', { cookie: a })).status).toBe(200);
    expect((await h.call('GET', '/me/notifications', { cookie: a })).body.notifications).toHaveLength(0);
    expect((await h.call('GET', '/me/notifications', { cookie: b })).body.notifications.length).toBeGreaterThan(0);
  });
});
