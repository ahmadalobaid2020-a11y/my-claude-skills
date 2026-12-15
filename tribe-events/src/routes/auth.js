import { Router } from 'express';
import { HttpError, tx } from '../db.js';
import { normalizePhone } from '../phone.js';
import { hashPassword, verifyPassword, createSession, sessionCookie, sha, requireUser } from '../auth.js';
import { notify } from '../notify.js';

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

export function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 6) throw new HttpError(400, 'كلمة المرور ٦ أحرف على الأقل');
}

export function checkName(name) {
  if (typeof name !== 'string' || !name.trim() || name.length > 80) throw new HttpError(400, 'اكتب الاسم');
  return name.trim();
}

export function authRoutes({ db, config, now }) {
  const r = Router();
  const attempts = new Map(); // phone -> {count, since}
  const secure = config.baseUrl.startsWith('https://');

  r.get('/config', (_req, res) => {
    res.json({
      mapsKey: config.mapsKey,
      timeZone: config.timeZone,
      regions: db.prepare('SELECT id, name, parent_id FROM regions ORDER BY parent_id IS NOT NULL, id').all(),
    });
  });

  r.post('/auth/register', (req, res) => {
    const name = checkName(req.body.name);
    checkPassword(req.body.password);
    const phone = normalizePhone(req.body.phone, config.cc);
    if (!phone) throw new HttpError(400, 'رقم الجوال غير صحيح');
    const regionId = req.body.region_id ?? null;
    if (regionId != null && !db.prepare('SELECT 1 FROM regions WHERE id = ?').get(regionId))
      throw new HttpError(400, 'المنطقة غير موجودة');
    const hash = hashPassword(req.body.password);
    const at = now().toISOString();

    const result = tx(db, () => {
      const existing = db
        .prepare('SELECT p.* FROM phones ph JOIN people p ON p.id = ph.person_id WHERE ph.phone = ?')
        .get(phone);
      if (existing) {
        if (existing.account !== 'none') throw new HttpError(409, 'هذا الرقم مسجل من قبل');
        // The owner added this person earlier: attach a login to the same record, pending approval.
        db.prepare("UPDATE people SET password_hash = ?, account = 'pending' WHERE id = ?").run(hash, existing.id);
        return { id: existing.id, owner: false };
      }
      const ownerExists = db.prepare("SELECT 1 FROM people WHERE role = 'owner'").get();
      const ownerPhone = normalizePhone(config.ownerPhone || '', config.cc);
      const isOwner = !ownerExists && (ownerPhone ? ownerPhone === phone : true);
      const person = db
        .prepare(
          'INSERT INTO people (name, region_id, role, status, account, password_hash, created_at) VALUES (?,?,?,?,?,?,?)',
        )
        .run(name, regionId, isOwner ? 'owner' : 'member', isOwner ? 'approved' : 'pending', isOwner ? 'active' : 'pending', hash, at);
      db.prepare('INSERT INTO phones (person_id, phone, is_primary, status) VALUES (?,?,1,?)').run(
        person.lastInsertRowid,
        phone,
        isOwner ? 'approved' : 'pending',
      );
      return { id: Number(person.lastInsertRowid), owner: isOwner };
    });

    if (result.owner) {
      res.setHeader('Set-Cookie', sessionCookie(createSession(db, result.id, now()), secure));
      return res.status(201).json({ status: 'active' });
    }
    const owners = db.prepare("SELECT id FROM people WHERE role = 'owner'").all().map((o) => o.id);
    notify(db, owners, { type: 'account', title: `طلب تسجيل جديد: ${name}`, body: 'افتح لوحة الإدارة لاعتماده.' }, now());
    res.status(201).json({ status: 'pending' });
  });

  r.post('/auth/login', (req, res) => {
    const phone = normalizePhone(req.body.phone, config.cc);
    if (!phone || typeof req.body.password !== 'string') throw new HttpError(400, 'اكتب رقم الجوال وكلمة المرور');
    const t = now().getTime();
    const a = attempts.get(phone);
    if (a && t - a.since < WINDOW_MS && a.count >= MAX_ATTEMPTS)
      throw new HttpError(429, 'محاولات كثيرة. حاول بعد ربع ساعة');
    const row = db
      .prepare(
        `SELECT p.id, p.password_hash, p.account, p.status, ph.status AS phone_status
           FROM phones ph JOIN people p ON p.id = ph.person_id WHERE ph.phone = ?`,
      )
      .get(phone);
    if (!row || !verifyPassword(req.body.password, row.password_hash)) {
      attempts.set(phone, a && t - a.since < WINDOW_MS ? { count: a.count + 1, since: a.since } : { count: 1, since: t });
      throw new HttpError(401, 'رقم الجوال أو كلمة المرور غير صحيحة');
    }
    attempts.delete(phone);
    if (row.account !== 'active' || row.status !== 'approved')
      throw new HttpError(403, 'حسابك بانتظار اعتماد صاحب التطبيق');
    if (row.phone_status !== 'approved') throw new HttpError(403, 'هذا الرقم لم يُعتمد بعد. ادخل برقمك الأساسي');
    res.setHeader('Set-Cookie', sessionCookie(createSession(db, row.id, now()), secure));
    res.json({ ok: true });
  });

  r.post('/auth/logout', (req, res) => {
    if (req.sessionToken) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(req.sessionToken));
    res.setHeader('Set-Cookie', sessionCookie('', secure));
    res.json({ ok: true });
  });

  // Completes a one-time link the owner generated. The owner never learns the password.
  r.post('/auth/reset', (req, res) => {
    checkPassword(req.body.password);
    const hash = sha(String(req.body.token || ''));
    const row = db.prepare('SELECT * FROM reset_tokens WHERE token_hash = ? AND expires_at > ?').get(hash, now().toISOString());
    if (!row) throw new HttpError(400, 'الرابط غير صالح أو انتهت مدته. اطلب رابطًا جديدًا من صاحب التطبيق');
    tx(db, () => {
      db.prepare('DELETE FROM reset_tokens WHERE person_id = ?').run(row.person_id);
      db.prepare('DELETE FROM sessions WHERE person_id = ?').run(row.person_id);
      db.prepare("UPDATE people SET password_hash = ?, account = 'active', status = 'approved' WHERE id = ?").run(
        hashPassword(req.body.password),
        row.person_id,
      );
      db.prepare("UPDATE phones SET status = 'approved' WHERE person_id = ? AND is_primary = 1").run(row.person_id);
    });
    res.json({ ok: true });
  });

  r.get('/me', requireUser, (req, res) => {
    const phones = db
      .prepare('SELECT id, phone, is_primary, status FROM phones WHERE person_id = ? ORDER BY is_primary DESC, id')
      .all(req.user.id);
    const unread = db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE person_id = ? AND read_at IS NULL').get(req.user.id).n;
    res.json({ id: req.user.id, name: req.user.name, role: req.user.role, region_id: req.user.region_id, phones, unread });
  });

  return r;
}
