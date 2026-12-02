import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';

const WHEN = '2026-12-20T17:00:00.000Z';
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 1)]);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');

async function cast() {
  const s = await start();
  const salem = await s.member('سالم', '0500000002', s.north);
  const fahad = await s.member('فهد', '0500000003', s.north);
  const nasser = await s.member('ناصر', '0500000004', s.south);
  // no text at all: the attachment is the details
  const ev = (await salem.post('/events', { title: 'زواج', starts_at: WHEN, visibility: 'private', person_ids: [fahad.id] })).body;
  return { s, salem, fahad, nasser, ev, path: `/events/${ev.id}/attachment` };
}

test('the sender attaches an image or a PDF, and only people who see the event can open it', async () => {
  const { s, salem, fahad, nasser, ev, path } = await cast();
  assert.equal(ev.attachment, null);
  assert.equal((await fahad.download(path)).status, 404);

  assert.equal((await salem.upload(path, PNG, 'image/png', 'بطاقة الدعوة.png')).status, 200);
  const seen = (await fahad.get(`/events/${ev.id}`)).body.attachment;
  assert.deepEqual(seen, { name: 'بطاقة الدعوة.png', mime: 'image/png', size: PNG.length });
  const got = await fahad.download(path);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(got.body.equals(PNG));

  for (const who of [nasser, s.owner]) assert.equal((await who.download(path)).status, 404);
  assert.equal((await s.client().download(path)).status, 401);
  assert.equal((await fahad.upload(path, PNG, 'image/png', 'x.png')).status, 403);
  assert.equal((await fahad.del(path)).status, 403);

  // a new file replaces the old one
  await salem.upload(path, PDF, 'application/pdf', 'الدعوة.pdf');
  assert.equal((await fahad.download(path)).headers.get('content-type'), 'application/pdf');
  assert.match((await salem.get(`/events/${ev.id}/send-list`)).body.text, /مرفق/);

  assert.equal((await salem.del(path)).status, 200);
  assert.equal((await salem.get(`/events/${ev.id}`)).body.attachment, null);
  assert.doesNotMatch((await salem.get(`/events/${ev.id}/send-list`)).body.text, /مرفق/);
  s.close();
});

test('only real images and PDFs up to 5 MB are accepted, whatever the upload claims to be', async () => {
  const { s, salem, path } = await cast();
  const html = Buffer.from('<html><script>alert(1)</script></html>');
  assert.equal((await salem.upload(path, html, 'image/png', 'x.png')).status, 400);
  assert.equal((await salem.upload(path, html, 'text/html', 'x.html')).status, 400);
  const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
  assert.equal((await salem.upload(path, big, 'image/png', 'big.png')).status, 413);
  // the type comes from the bytes, not from the label
  await salem.upload(path, PDF, 'image/png', 'a.png');
  assert.equal((await salem.download(path)).headers.get('content-type'), 'application/pdf');
  s.close();
});

test('deleting the event removes its attachment', async () => {
  const { s, salem, ev, path } = await cast();
  await salem.upload(path, PNG, 'image/png', 'a.png');
  await salem.del(`/events/${ev.id}`);
  assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM attachments').get().n, 0);
  s.close();
});
