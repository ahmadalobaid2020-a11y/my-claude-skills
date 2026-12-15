import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';
import { processDue } from '../src/reminders.js';

const WHEN = '2026-12-20T17:00:00.000Z';

async function cast() {
  const s = await start();
  const salem = await s.member('سالم', '0500000002', s.north);
  const fahad = await s.member('فهد', '0500000003', s.north);
  const nasser = await s.member('ناصر', '0500000004', s.south);
  return { s, salem, fahad, nasser };
}
const types = async (c) => (await c.get('/notifications')).body.map((n) => n.type);

test('a private event is seen by its sender and recipients only, not even the owner', async () => {
  const { s, salem, fahad, nasser } = await cast();
  const ev = (await salem.post('/events', { title: 'زواج', starts_at: WHEN, visibility: 'private', person_ids: [fahad.id] })).body;

  for (const who of [salem, fahad]) {
    assert.equal((await who.get('/events')).body.length, 1);
    assert.equal((await who.get(`/events/${ev.id}`)).status, 200);
  }
  for (const who of [nasser, s.owner]) {
    assert.equal((await who.get('/events')).body.length, 0);
    assert.equal((await who.get(`/events/${ev.id}`)).status, 404);
    assert.equal((await who.get(`/events/${ev.id}/send-list`)).status, 404);
    assert.equal((await who.del(`/events/${ev.id}`)).status, 404);
    assert.equal((await who.get('/notifications')).body.some((n) => n.event_id === ev.id), false);
  }
  assert.equal((await s.client().get(`/events/${ev.id}`)).status, 401);
  // a recipient can read but not change, and does not see the other recipients
  assert.equal((await fahad.patch(`/events/${ev.id}`, { title: 'x' })).status, 403);
  assert.equal((await fahad.get(`/events/${ev.id}`)).body.recipients, undefined);
  assert.deepEqual(await types(fahad), ['invite', 'account']);
  s.close();
});

test('sending to a region reaches its approved members; a private event needs someone', async () => {
  const { s, salem, fahad, nasser } = await cast();
  await s.client().post('/auth/register', { name: 'معلّق', phone: '0500000009', region_id: s.north, password: 'secret1' });
  const ev = (await salem.post('/events', { title: 'اجتماع', starts_at: WHEN, visibility: 'private', region_ids: [s.north] })).body;
  assert.deepEqual(ev.recipients.map((r) => r.name), ['فهد']); // not the sender, not the pending one
  assert.equal((await nasser.get('/events')).body.length, 0);

  const both = (await salem.post('/events', { title: 'عشاء', starts_at: WHEN, visibility: 'private', region_ids: [s.south], person_ids: [fahad.id] })).body;
  assert.equal(both.recipients.length, 2);
  assert.equal((await salem.post('/events', { title: 'x', starts_at: WHEN, visibility: 'private', person_ids: [] })).status, 400);
  assert.equal((await salem.post('/events', { title: 'x', starts_at: 'not a date', visibility: 'public' })).status, 400);
  s.close();
});

test('a public event reaches everyone; only its sender edits; the owner may delete it', async () => {
  const { s, salem, fahad, nasser } = await cast();
  const ev = (await salem.post('/events', { title: 'عزاء', starts_at: WHEN, visibility: 'public' })).body;
  for (const who of [fahad, nasser, s.owner]) {
    assert.equal((await who.get('/events')).body.length, 1);
    assert.equal((await types(who)).includes('invite'), true);
  }
  assert.equal((await types(salem)).includes('invite'), false);
  assert.equal((await fahad.del(`/events/${ev.id}`)).status, 403);
  assert.equal((await s.owner.patch(`/events/${ev.id}`, { title: 'x' })).status, 403);
  assert.equal((await s.owner.del(`/events/${ev.id}`)).status, 200);
  assert.equal((await types(fahad))[0], 'cancel');
  assert.equal((await salem.get('/events')).body.length, 0);
  s.close();
});

test('editing: removed recipients lose access, added ones are invited, a new time is announced', async () => {
  const { s, salem, fahad, nasser } = await cast();
  const ev = (await salem.post('/events', { title: 'زواج', starts_at: WHEN, visibility: 'private', person_ids: [fahad.id] })).body;
  await salem.post(`/events/${ev.id}/send-list/${fahad.id}`, { sent: true });

  await salem.patch(`/events/${ev.id}`, { person_ids: [nasser.id] });
  assert.equal((await fahad.get(`/events/${ev.id}`)).status, 404);
  assert.equal((await fahad.get('/events')).body.length, 0);
  assert.equal((await nasser.get(`/events/${ev.id}`)).status, 200);
  assert.equal((await types(nasser))[0], 'invite');

  await salem.post(`/events/${ev.id}/send-list/${nasser.id}`, { sent: true });
  await salem.patch(`/events/${ev.id}`, { starts_at: '2026-12-21T17:00:00Z', place_name: 'قصر الأفراح' });
  assert.equal((await types(nasser))[0], 'update');
  assert.equal((await salem.get(`/events/${ev.id}/send-list`)).body.recipients[0].sent_at, null);
  assert.equal((await salem.patch(`/events/${ev.id}`, { visibility: 'public' })).status, 400);

  await salem.del(`/events/${ev.id}`);
  assert.equal((await types(nasser))[0], 'cancel');
  s.close();
});

test('deleting a member cancels their events for the people invited', async () => {
  const { s, salem, fahad } = await cast();
  await salem.post('/events', { title: 'زواج', starts_at: WHEN, visibility: 'private', person_ids: [fahad.id] });
  await s.owner.del(`/admin/people/${salem.id}`);
  assert.equal((await fahad.get('/events')).body.length, 0);
  assert.equal((await types(fahad))[0], 'cancel');
  s.close();
});

test('the WhatsApp list has a ready link per recipient and remembers who was sent', async () => {
  const { s, salem, fahad, nasser } = await cast();
  const ev = (await salem.post('/events', {
    title: 'زواج', description: 'حياكم الله', starts_at: WHEN, place_name: 'قصر الأفراح', lat: 24.7136, lng: 46.6753,
    visibility: 'private', person_ids: [fahad.id, nasser.id],
  })).body;
  const list = (await salem.get(`/events/${ev.id}/send-list`)).body;
  assert.equal(list.recipients.length, 2);
  const row = list.recipients.find((r) => r.person_id === fahad.id);
  assert.ok(row.wa_url.startsWith('https://wa.me/966500000003?text='));
  const text = decodeURIComponent(row.wa_url.split('?text=')[1]);
  for (const part of ['زواج', 'حياكم الله', 'قصر الأفراح', 'https://www.google.com/maps?q=24.7136,46.6753', 'سالم', `http://app.test/#/events/${ev.id}`, '20 ديسمبر 2026', '8:00'])
    assert.ok(text.includes(part), part);
  assert.ok(list.share_url.startsWith('https://wa.me/?text='));

  await salem.post(`/events/${ev.id}/send-list/${fahad.id}`, { sent: true });
  let again = (await salem.get(`/events/${ev.id}/send-list`)).body.recipients;
  assert.ok(again.find((r) => r.person_id === fahad.id).sent_at);
  assert.equal(again.find((r) => r.person_id === nasser.id).sent_at, null);
  assert.equal((await fahad.get(`/events/${ev.id}/send-list`)).status, 403);
  assert.equal((await salem.post(`/events/${ev.id}/send-list/${s.owner.id ?? 1}`, { sent: true })).status, 404);

  // resend: a new in-app notice and a clean list
  await salem.post(`/events/${ev.id}/resend`);
  again = (await salem.get(`/events/${ev.id}/send-list`)).body.recipients;
  assert.equal(again.every((r) => r.sent_at === null), true);
  assert.equal((await types(fahad))[0], 'resend');
  assert.equal((await fahad.post(`/events/${ev.id}/resend`)).status, 403);
  s.close();
});

test('a scheduled reminder notifies recipients and the sender once, at its time', async () => {
  const { s, salem, fahad, nasser } = await cast();
  const ev = (await salem.post('/events', {
    title: 'زواج', starts_at: WHEN, visibility: 'private', person_ids: [fahad.id],
    reminders: [{ offset_minutes: 1440 }, { at: '2026-12-10T09:00:00Z' }],
  })).body;
  assert.deepEqual(ev.reminders.map((r) => r.at), ['2026-12-10T09:00:00.000Z', '2026-12-19T17:00:00.000Z']);

  assert.equal(processDue(s.db, s.clock.now), 0);
  s.clock.now = new Date('2026-12-10T09:00:20Z');
  assert.equal(processDue(s.db, s.clock.now), 1);
  assert.equal(processDue(s.db, s.clock.now), 0);
  assert.equal((await types(fahad))[0], 'reminder');
  assert.equal((await types(salem))[0], 'reminder_sender');
  assert.equal((await types(nasser)).includes('reminder'), false);

  // the "day before" reminder follows the event when its time moves
  await salem.patch(`/events/${ev.id}`, { starts_at: '2026-12-25T17:00:00Z' });
  s.clock.now = new Date('2026-12-19T18:00:00Z');
  assert.equal(processDue(s.db, s.clock.now), 0);
  s.clock.now = new Date('2026-12-24T17:00:01Z');
  assert.equal(processDue(s.db, s.clock.now), 1);
  s.close();
});

test('a reminder for an event that already started notifies no one', async () => {
  const { s, salem, fahad } = await cast();
  await salem.post('/events', { title: 'قديم', starts_at: '2026-12-03T08:00:00Z', visibility: 'private', person_ids: [fahad.id], reminders: [{ offset_minutes: 60 }] });
  s.clock.now = new Date('2026-12-04T00:00:00Z'); // the server was off over the event
  assert.equal(processDue(s.db, s.clock.now), 0);
  assert.equal((await types(fahad)).includes('reminder'), false);
  s.close();
});

test('unread count and mark as read', async () => {
  const { s, salem, fahad } = await cast();
  await salem.post('/events', { title: 'زواج', starts_at: WHEN, visibility: 'private', person_ids: [fahad.id] });
  assert.equal((await fahad.get('/me')).body.unread, 2);
  await fahad.post('/notifications/read');
  assert.equal((await fahad.get('/me')).body.unread, 0);
  s.close();
});
