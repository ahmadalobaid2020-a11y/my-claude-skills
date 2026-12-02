import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

export const config = { ownerPhone: '', cc: '966', timeZone: 'Asia/Riyadh', baseUrl: 'http://app.test', mapsKey: '' };

// Starts the app on a free port with an in-memory database and a clock the test controls.
export async function start(overrides = {}) {
  const db = openDb();
  const clock = { now: new Date('2026-12-02T08:00:00Z') };
  const app = createApp({ db, config: { ...config, ...overrides }, now: () => clock.now });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  // A client keeps its own session cookie, like one person's browser.
  const client = () => {
    let cookie = '';
    const call = async (method, path, body) => {
      const res = await fetch(base + path, {
        method,
        headers: { cookie, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const set = res.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      return { status: res.status, body: await res.json() };
    };
    // Sends or fetches a file as raw bytes.
    const file = async (method, path, bytes, type, name) => {
      const res = await fetch(base + path, {
        method,
        headers: { cookie, ...(bytes ? { 'content-type': type, 'x-filename': encodeURIComponent(name) } : {}) },
        body: bytes,
      });
      const isJson = (res.headers.get('content-type') || '').includes('json');
      return { status: res.status, headers: res.headers, body: isJson ? await res.json() : Buffer.from(await res.arrayBuffer()) };
    };
    return {
      upload: (p, bytes, type, name) => file('PUT', p, bytes, type, name),
      download: (p) => file('GET', p),
      get: (p) => call('GET', p),
      post: (p, b = {}) => call('POST', p, b),
      patch: (p, b = {}) => call('PATCH', p, b),
      del: (p) => call('DELETE', p),
    };
  };

  // Registers the owner, two regions, and helpers to add approved members.
  const owner = client();
  await owner.post('/auth/register', { name: 'الشيخ', phone: '0500000001', password: 'secret1' });
  const north = (await owner.post('/admin/regions', { name: 'الشمال' })).body.id;
  const south = (await owner.post('/admin/regions', { name: 'الجنوب' })).body.id;
  const member = async (name, phone, region_id) => {
    const c = client();
    await c.post('/auth/register', { name, phone, region_id, password: 'secret1' });
    const pending = (await owner.get('/admin/pending')).body.accounts.find((a) => a.name === name);
    await owner.post(`/admin/people/${pending.id}/approve`);
    await c.post('/auth/login', { phone, password: 'secret1' });
    c.id = pending.id;
    return c;
  };
  return { origin: base.slice(0, -4), db, clock, client, owner, member, north, south, close: () => server.close() };
}
