import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, seedRegions } from '../src/db.js';
import { SAUDI_REGIONS } from '../src/regions-data.js';
import { start } from './helpers.js';

test('a new database gets the 13 Saudi regions with their governorates, once', () => {
  const db = openDb();
  assert.equal(seedRegions(db, SAUDI_REGIONS), true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM regions WHERE parent_id IS NULL').get().n, 13);
  const total = Object.values(SAUDI_REGIONS).flat().length;
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM regions WHERE parent_id IS NOT NULL').get().n, total);
  // a governorate may carry its region's name
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM regions WHERE name = 'الرياض'").get().n, 2);
  assert.equal(seedRegions(db, SAUDI_REGIONS), false);
  for (const list of Object.values(SAUDI_REGIONS)) assert.equal(new Set(list).size, list.length);
});

test('an older database with flat regions is upgraded without losing them', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'tribe-')), 'old.db');
  const old = new DatabaseSync(file);
  old.exec("CREATE TABLE regions (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE); INSERT INTO regions (name) VALUES ('الشمال');");
  old.close();
  const db = openDb(file);
  assert.deepEqual({ ...db.prepare('SELECT id, name, parent_id FROM regions').get() }, { id: 1, name: 'الشمال', parent_id: null });
  db.prepare('INSERT INTO regions (name, parent_id) VALUES (?, 1)').run('الشمال');
  db.close();
});

test('sending to a main region reaches its governorates; sending to a governorate reaches only it', async () => {
  const s = await start();
  const sub = async (name, parent_id) => (await s.owner.post('/admin/regions', { name, parent_id })).body.id;
  const kharj = await sub('الخرج', s.north);
  const zulfi = await sub('الزلفي', s.north);
  const salem = await s.member('سالم', '0500000002', s.south);
  const inMain = await s.member('فهد', '0500000003', s.north);
  const inKharj = await s.member('ناصر', '0500000004', kharj);
  const inZulfi = await s.member('خالد', '0500000005', zulfi);
  const names = async (body) => (await salem.post('/events', { title: 'x', starts_at: '2026-12-20T17:00:00Z', visibility: 'private', ...body })).body.recipients.map((r) => r.name).sort();

  assert.deepEqual(await names({ region_ids: [s.north] }), ['خالد', 'فهد', 'ناصر'].sort());
  assert.deepEqual(await names({ region_ids: [kharj] }), ['ناصر']);
  assert.deepEqual(await names({ region_ids: [kharj, zulfi] }), ['خالد', 'ناصر'].sort());

  const row = (await salem.get('/people')).body.find((p) => p.id === inKharj.id);
  assert.equal(row.region_name, 'الشمال، الخرج');
  assert.equal(row.main_region_id, s.north);
  assert.equal((await salem.get('/people')).body.find((p) => p.id === inMain.id).main_region_id, s.north);
  assert.ok(inZulfi.id);

  // names are unique among siblings only; governorates hang off main regions only
  assert.equal((await s.owner.post('/admin/regions', { name: 'الخرج', parent_id: s.north })).status, 409);
  assert.equal((await s.owner.post('/admin/regions', { name: 'الخرج', parent_id: s.south })).status, 201);
  assert.equal((await s.owner.post('/admin/regions', { name: 'الشمال', parent_id: s.north })).status, 201);
  assert.equal((await s.owner.post('/admin/regions', { name: 'x', parent_id: kharj })).status, 400);
  // deleting a main region removes its governorates and leaves its people without a region
  await s.owner.del(`/admin/regions/${s.north}`);
  assert.equal((await s.owner.get('/config')).body.regions.some((r) => r.parent_id === s.north), false);
  assert.equal((await salem.get('/people')).body.find((p) => p.id === inKharj.id).region_id, null);
  s.close();
});
