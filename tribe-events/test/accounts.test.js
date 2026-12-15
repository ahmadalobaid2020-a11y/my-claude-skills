import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone } from '../src/phone.js';
import { start } from './helpers.js';

test('phone numbers typed in any common way become one stored form', () => {
  for (const raw of ['0501234567', '501234567', '+966 50 123 4567', '00966501234567', '966501234567', '٠٥٠١٢٣٤٥٦٧', '050-123-4567'])
    assert.equal(normalizePhone(raw), '966501234567', raw);
  assert.equal(normalizePhone('+971501234567'), '971501234567');
  for (const bad of ['', 'abc', '123', null, undefined]) assert.equal(normalizePhone(bad), null);
});

test('first registrant is the owner; later ones wait for approval', async () => {
  const s = await start();
  assert.equal((await s.owner.get('/me')).body.role, 'owner');

  const c = s.client();
  const reg = await c.post('/auth/register', { name: 'سالم', phone: '0500000002', region_id: s.north, password: 'secret1' });
  assert.equal(reg.body.status, 'pending');
  assert.equal((await c.post('/auth/login', { phone: '0500000002', password: 'secret1' })).status, 403);
  assert.equal((await c.get('/people')).status, 401);
  // not in the directory yet
  assert.equal((await s.owner.get('/people')).body.some((p) => p.name === 'سالم'), false);

  const pending = (await s.owner.get('/admin/pending')).body.accounts;
  assert.equal(pending.length, 1);
  await s.owner.post(`/admin/people/${pending[0].id}/approve`);
  assert.equal((await c.post('/auth/login', { phone: '0500000002', password: 'secret1' })).status, 200);
  assert.equal((await c.get('/people')).body.find((p) => p.name === 'سالم').phone, '966500000002');
  s.close();
});

test('OWNER_PHONE decides the owner when set', async () => {
  const s = await start({ ownerPhone: '0500000001' });
  assert.equal((await s.owner.get('/me')).body.role, 'owner');
  s.close();
});

test('wrong password, duplicate phone and login rate limit', async () => {
  const s = await start();
  assert.equal((await s.client().post('/auth/register', { name: 'x', phone: '0500000001', password: 'secret1' })).status, 409);
  const c = s.client();
  for (let i = 0; i < 10; i++) assert.equal((await c.post('/auth/login', { phone: '0500000001', password: 'nope' })).status, 401);
  assert.equal((await c.post('/auth/login', { phone: '0500000001', password: 'secret1' })).status, 429);
  s.close();
});

test('a member manages only their own numbers, and new numbers wait for approval', async () => {
  const s = await start();
  const a = await s.member('سالم', '0500000002', s.north);
  const b = await s.member('فهد', '0500000003', s.south);

  assert.equal((await a.post('/me/phones', { phone: '0511111111' })).body.status, 'pending');
  const dir = (await b.get('/people')).body.find((p) => p.name === 'سالم');
  assert.deepEqual(dir.phones, ['966500000002']);

  const extra = (await a.get('/me')).body.phones.find((p) => !p.is_primary);
  assert.equal((await b.del(`/me/phones/${extra.id}`)).status, 403);
  assert.equal((await b.post(`/me/phones/${extra.id}/primary`)).status, 403);
  assert.equal((await a.post(`/me/phones/${extra.id}/primary`)).status, 400); // not approved yet

  const pend = (await s.owner.get('/admin/pending')).body.phones;
  await s.owner.post(`/admin/phones/${pend[0].id}/approve`);
  assert.deepEqual((await b.get('/people')).body.find((p) => p.name === 'سالم').phones, ['966500000002', '966511111111']);
  assert.equal((await a.post(`/me/phones/${extra.id}/primary`)).status, 200);
  assert.equal((await b.get('/people')).body.find((p) => p.name === 'سالم').phone, '966511111111');
  s.close();
});

test('members cannot use owner controls', async () => {
  const s = await start();
  const a = await s.member('سالم', '0500000002', s.north);
  const b = await s.member('فهد', '0500000003', s.south);
  assert.equal((await a.post('/admin/people', { name: 'x', phone: '0522222222' })).status, 403);
  assert.equal((await a.del(`/admin/people/${b.id}`)).status, 403);
  assert.equal((await a.get('/admin/pending')).status, 403);
  assert.equal((await a.post('/admin/regions', { name: 'x' })).status, 403);
  assert.equal((await a.post(`/admin/people/${b.id}/reset-link`)).status, 403);
  s.close();
});

test('owner adds, edits and deletes people; a deleted member is signed out', async () => {
  const s = await start();
  const a = await s.member('سالم', '0500000002', s.north);
  const added = await s.owner.post('/admin/people', { name: 'ناصر', phone: '0533333333', region_id: s.south });
  assert.equal(added.status, 201);
  await s.owner.patch(`/admin/people/${added.body.id}`, { name: 'ناصر بن علي' });
  const row = (await a.get('/people')).body.find((p) => p.id === added.body.id);
  assert.equal(row.name, 'ناصر بن علي');
  assert.equal(row.has_account, false);

  await s.owner.del(`/admin/people/${a.id}`);
  assert.equal((await a.get('/me')).status, 401);
  assert.equal((await s.owner.get('/people')).body.some((p) => p.id === a.id), false);
  const me = (await s.owner.get('/me')).body.id;
  assert.equal((await s.owner.del(`/admin/people/${me}`)).status, 400);
  s.close();
});

test('claiming an owner-added number needs approval and keeps earlier invitations', async () => {
  const s = await start();
  const sender = await s.member('سالم', '0500000002', s.north);
  const added = (await s.owner.post('/admin/people', { name: 'ناصر', phone: '0533333333', region_id: s.south })).body;
  await sender.post('/events', { title: 'زواج', starts_at: '2026-12-20T17:00:00Z', visibility: 'private', person_ids: [added.id] });

  const c = s.client();
  assert.equal((await c.post('/auth/register', { name: 'منتحل', phone: '0533333333', password: 'secret1' })).body.status, 'pending');
  assert.equal((await c.post('/auth/login', { phone: '0533333333', password: 'secret1' })).status, 403);
  assert.equal((await s.owner.get('/people')).body.filter((p) => p.phone === '966533333333').length, 1);

  // rejecting a claim keeps the directory entry and drops the login
  const claim = (await s.owner.get('/admin/pending')).body.accounts[0];
  assert.equal(claim.claim, true);
  await s.owner.post(`/admin/people/${claim.id}/reject`);
  assert.equal((await s.owner.get('/people')).body.some((p) => p.id === added.id), true);
  assert.equal((await c.post('/auth/login', { phone: '0533333333', password: 'secret1' })).status, 401);

  await c.post('/auth/register', { name: 'ناصر', phone: '0533333333', password: 'secret2' });
  await s.owner.post(`/admin/people/${added.id}/approve`);
  await c.post('/auth/login', { phone: '0533333333', password: 'secret2' });
  assert.equal((await c.get('/events')).body.length, 1);
  assert.equal((await c.get('/notifications')).body.some((n) => n.type === 'invite'), true);
  s.close();
});

test('reset link lets the person choose a password once', async () => {
  const s = await start();
  const a = await s.member('سالم', '0500000002', s.north);
  const link = (await s.owner.post(`/admin/people/${a.id}/reset-link`)).body;
  const token = link.url.split('/#/reset/')[1];
  assert.ok(link.wa_url.startsWith('https://wa.me/966500000002?text='));
  assert.equal((await s.client().post('/auth/reset', { token, password: 'newpass1' })).status, 200);
  assert.equal((await a.get('/me')).status, 401); // old sessions end
  assert.equal((await s.client().post('/auth/reset', { token, password: 'again12' })).status, 400);
  assert.equal((await s.client().post('/auth/login', { phone: '0500000002', password: 'newpass1' })).status, 200);
  assert.equal((await s.client().post('/auth/login', { phone: '0500000002', password: 'secret1' })).status, 401);
  s.close();
});
