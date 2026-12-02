import { Router } from 'express';
import { HttpError, tx, REGION_JOIN, REGION_NAME } from '../db.js';
import { normalizePhone } from '../phone.js';
import { requireUser, requireOwner, newToken, sha } from '../auth.js';
import { notify, deleteEvent } from '../notify.js';
import { waUrl } from '../message.js';
import { checkName } from './auth.js';

export function peopleRoutes({ db, config, now }) {
  const r = Router();

  const person = (id) => {
    const p = db.prepare('SELECT * FROM people WHERE id = ?').get(Number(id));
    if (!p) throw new HttpError(404, 'الشخص غير موجود');
    return p;
  };
  const parsePhone = (raw) => {
    const phone = normalizePhone(raw, config.cc);
    if (!phone) throw new HttpError(400, 'رقم الجوال غير صحيح');
    if (db.prepare('SELECT 1 FROM phones WHERE phone = ?').get(phone)) throw new HttpError(409, 'هذا الرقم مسجل من قبل');
    return phone;
  };
  const checkRegion = (id) => {
    if (id == null || id === '') return null;
    if (!db.prepare('SELECT 1 FROM regions WHERE id = ?').get(Number(id))) throw new HttpError(400, 'المنطقة غير موجودة');
    return Number(id);
  };
  const owners = () => db.prepare("SELECT id FROM people WHERE role = 'owner'").all().map((o) => o.id);

  // ---- directory -------------------------------------------------------
  r.get('/people', requireUser, (_req, res) => {
    const people = db
      .prepare(
        `SELECT p.id, p.name, p.role, p.region_id, COALESCE(r.parent_id, r.id) AS main_region_id, ${REGION_NAME},
                p.account != 'none' AS has_account
           FROM people p ${REGION_JOIN}
          WHERE p.status = 'approved' ORDER BY p.name`,
      )
      .all();
    const phones = db.prepare("SELECT person_id, phone, is_primary FROM phones WHERE status = 'approved' ORDER BY is_primary DESC, id").all();
    const byPerson = Map.groupBy(phones, (ph) => ph.person_id);
    res.json(
      people.map((p) => {
        const list = (byPerson.get(p.id) || []).map((ph) => ph.phone);
        return { ...p, has_account: !!p.has_account, phone: list[0] || null, phones: list };
      }),
    );
  });

  // ---- my profile ------------------------------------------------------
  r.patch('/me', requireUser, (req, res) => {
    const name = req.body.name === undefined ? req.user.name : checkName(req.body.name);
    const regionId = req.body.region_id === undefined ? req.user.region_id : checkRegion(req.body.region_id);
    db.prepare('UPDATE people SET name = ?, region_id = ? WHERE id = ?').run(name, regionId, req.user.id);
    res.json({ ok: true });
  });

  r.post('/me/phones', requireUser, (req, res) => {
    const phone = parsePhone(req.body.phone);
    const isOwner = req.user.role === 'owner';
    db.prepare('INSERT INTO phones (person_id, phone, is_primary, status) VALUES (?,?,0,?)').run(
      req.user.id,
      phone,
      isOwner ? 'approved' : 'pending',
    );
    if (!isOwner)
      notify(db, owners(), { type: 'account', title: `رقم جديد بانتظار الاعتماد: ${req.user.name}`, body: phone }, now());
    res.status(201).json({ status: isOwner ? 'approved' : 'pending' });
  });

  const ownPhone = (req) => {
    const ph = db.prepare('SELECT * FROM phones WHERE id = ?').get(Number(req.params.id));
    if (!ph) throw new HttpError(404, 'الرقم غير موجود');
    if (ph.person_id !== req.user.id) throw new HttpError(403, 'لا تستطيع تعديل أرقام غيرك');
    return ph;
  };

  r.delete('/me/phones/:id', requireUser, (req, res) => {
    const ph = ownPhone(req);
    if (ph.is_primary) throw new HttpError(400, 'لا يمكن حذف الرقم الأساسي. اجعل رقمًا آخر أساسيًا أولًا');
    db.prepare('DELETE FROM phones WHERE id = ?').run(ph.id);
    res.json({ ok: true });
  });

  r.post('/me/phones/:id/primary', requireUser, (req, res) => {
    const ph = ownPhone(req);
    if (ph.status !== 'approved') throw new HttpError(400, 'الرقم لم يُعتمد بعد');
    tx(db, () => {
      db.prepare('UPDATE phones SET is_primary = 0 WHERE person_id = ?').run(req.user.id);
      db.prepare('UPDATE phones SET is_primary = 1 WHERE id = ?').run(ph.id);
    });
    res.json({ ok: true });
  });

  // ---- notifications ---------------------------------------------------
  r.get('/notifications', requireUser, (req, res) => {
    res.json(
      db
        .prepare('SELECT id, event_id, type, title, body, created_at, read_at FROM notifications WHERE person_id = ? ORDER BY id DESC LIMIT 200')
        .all(req.user.id),
    );
  });

  r.post('/notifications/read', requireUser, (req, res) => {
    db.prepare('UPDATE notifications SET read_at = ? WHERE person_id = ? AND read_at IS NULL').run(now().toISOString(), req.user.id);
    res.json({ ok: true });
  });

  // ---- regions (owner) -------------------------------------------------
  const regionName = (raw) => {
    if (typeof raw !== 'string' || !raw.trim() || raw.length > 60) throw new HttpError(400, 'اكتب اسم المنطقة');
    return raw.trim();
  };
  // A name must be unique among its siblings: two regions, or two governorates of one region.
  const nameTaken = (name, parentId, exceptId = 0) =>
    !!db.prepare('SELECT 1 FROM regions WHERE name = ? AND parent_id IS ? AND id != ?').get(name, parentId, exceptId);
  r.post('/admin/regions', requireOwner, (req, res) => {
    const name = regionName(req.body.name);
    const parentId = req.body.parent_id == null || req.body.parent_id === '' ? null : Number(req.body.parent_id);
    if (parentId != null && !db.prepare('SELECT 1 FROM regions WHERE id = ? AND parent_id IS NULL').get(parentId))
      throw new HttpError(400, 'المنطقة الرئيسية غير موجودة');
    if (nameTaken(name, parentId)) throw new HttpError(409, 'الاسم موجود من قبل');
    const out = db.prepare('INSERT INTO regions (name, parent_id) VALUES (?, ?)').run(name, parentId);
    res.status(201).json({ id: Number(out.lastInsertRowid), name, parent_id: parentId });
  });
  r.patch('/admin/regions/:id', requireOwner, (req, res) => {
    const name = regionName(req.body.name);
    const row = db.prepare('SELECT * FROM regions WHERE id = ?').get(Number(req.params.id));
    if (!row) throw new HttpError(404, 'المنطقة غير موجودة');
    if (nameTaken(name, row.parent_id, row.id)) throw new HttpError(409, 'الاسم موجود من قبل');
    db.prepare('UPDATE regions SET name = ? WHERE id = ?').run(name, row.id);
    res.json({ ok: true });
  });
  r.delete('/admin/regions/:id', requireOwner, (req, res) => {
    db.prepare('DELETE FROM regions WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---- people (owner) --------------------------------------------------
  r.get('/admin/pending', requireOwner, (_req, res) => {
    const accounts = db
      .prepare(
        `SELECT p.id, p.name, p.status, ${REGION_NAME},
                (SELECT phone FROM phones WHERE person_id = p.id AND is_primary = 1) AS phone
           FROM people p ${REGION_JOIN}
          WHERE p.account = 'pending' ORDER BY p.id`,
      )
      .all()
      .map((p) => ({ ...p, claim: p.status === 'approved' }));
    const phones = db
      .prepare(
        `SELECT ph.id, ph.phone, p.name FROM phones ph JOIN people p ON p.id = ph.person_id
          WHERE ph.status = 'pending' AND p.status = 'approved' AND ph.is_primary = 0 ORDER BY ph.id`,
      )
      .all();
    res.json({ accounts, phones });
  });

  r.post('/admin/people', requireOwner, (req, res) => {
    const name = checkName(req.body.name);
    const phone = parsePhone(req.body.phone);
    const regionId = checkRegion(req.body.region_id);
    const id = tx(db, () => {
      const out = db
        .prepare("INSERT INTO people (name, region_id, status, account, created_at) VALUES (?,?,'approved','none',?)")
        .run(name, regionId, now().toISOString());
      db.prepare("INSERT INTO phones (person_id, phone, is_primary, status) VALUES (?,?,1,'approved')").run(out.lastInsertRowid, phone);
      return Number(out.lastInsertRowid);
    });
    res.status(201).json({ id });
  });

  r.patch('/admin/people/:id', requireOwner, (req, res) => {
    const p = person(req.params.id);
    const name = req.body.name === undefined ? p.name : checkName(req.body.name);
    const regionId = req.body.region_id === undefined ? p.region_id : checkRegion(req.body.region_id);
    db.prepare('UPDATE people SET name = ?, region_id = ? WHERE id = ?').run(name, regionId, p.id);
    res.json({ ok: true });
  });

  r.post('/admin/people/:id/approve', requireOwner, (req, res) => {
    const p = person(req.params.id);
    if (p.account !== 'pending') throw new HttpError(400, 'لا يوجد طلب بانتظار الاعتماد');
    tx(db, () => {
      db.prepare("UPDATE people SET status = 'approved', account = 'active' WHERE id = ?").run(p.id);
      db.prepare("UPDATE phones SET status = 'approved' WHERE person_id = ? AND is_primary = 1").run(p.id);
      notify(db, [p.id], { type: 'account', title: 'تم اعتماد حسابك', body: 'تستطيع الآن إرسال مناسباتك.' }, now());
    });
    res.json({ ok: true });
  });

  // Rejecting a new registration removes it. Rejecting a claim on an
  // owner-added person only removes the login and keeps the directory entry.
  r.post('/admin/people/:id/reject', requireOwner, (req, res) => {
    const p = person(req.params.id);
    if (p.account !== 'pending') throw new HttpError(400, 'لا يوجد طلب بانتظار الاعتماد');
    if (p.status === 'approved') db.prepare("UPDATE people SET account = 'none', password_hash = NULL WHERE id = ?").run(p.id);
    else db.prepare('DELETE FROM people WHERE id = ?').run(p.id);
    res.json({ ok: true });
  });

  r.delete('/admin/people/:id', requireOwner, (req, res) => {
    const p = person(req.params.id);
    if (p.role === 'owner') throw new HttpError(400, 'لا يمكن حذف صاحب التطبيق');
    tx(db, () => {
      for (const ev of db.prepare('SELECT * FROM events WHERE creator_id = ?').all(p.id)) deleteEvent(db, ev, now());
      db.prepare('DELETE FROM people WHERE id = ?').run(p.id);
    });
    res.json({ ok: true });
  });

  r.post('/admin/people/:id/phones', requireOwner, (req, res) => {
    const p = person(req.params.id);
    const phone = parsePhone(req.body.phone);
    db.prepare("INSERT INTO phones (person_id, phone, is_primary, status) VALUES (?,?,0,'approved')").run(p.id, phone);
    res.status(201).json({ ok: true });
  });

  r.post('/admin/phones/:id/approve', requireOwner, (req, res) => {
    const out = db.prepare("UPDATE phones SET status = 'approved' WHERE id = ?").run(Number(req.params.id));
    if (!out.changes) throw new HttpError(404, 'الرقم غير موجود');
    res.json({ ok: true });
  });

  r.delete('/admin/phones/:id', requireOwner, (req, res) => {
    const ph = db.prepare('SELECT * FROM phones WHERE id = ?').get(Number(req.params.id));
    if (!ph) throw new HttpError(404, 'الرقم غير موجود');
    if (ph.is_primary) throw new HttpError(400, 'هذا الرقم الأساسي. احذف الشخص نفسه أو غيّر رقمه الأساسي');
    db.prepare('DELETE FROM phones WHERE id = ?').run(ph.id);
    res.json({ ok: true });
  });

  // One-time link the person opens to choose a password. Works for forgotten
  // passwords and for inviting someone the owner added by hand.
  r.post('/admin/people/:id/reset-link', requireOwner, (req, res) => {
    const p = person(req.params.id);
    const token = newToken();
    const expires = new Date(now().getTime() + 24 * 3600e3).toISOString();
    db.prepare('DELETE FROM reset_tokens WHERE person_id = ?').run(p.id);
    db.prepare('INSERT INTO reset_tokens (token_hash, person_id, expires_at) VALUES (?,?,?)').run(sha(token), p.id, expires);
    const url = `${config.baseUrl}/#/reset/${token}`;
    const phone = db.prepare('SELECT phone FROM phones WHERE person_id = ? AND is_primary = 1').get(p.id)?.phone;
    res.json({ url, wa_url: waUrl(phone, `رابط اختيار كلمة المرور في تطبيق المناسبات (صالح ٢٤ ساعة ولمرة واحدة):\n${url}`) });
  });

  return r;
}
