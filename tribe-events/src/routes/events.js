import { Router } from 'express';
import { HttpError, tx, REGION_JOIN, REGION_NAME } from '../db.js';
import { requireUser } from '../auth.js';
import { notify, audience, deleteEvent } from '../notify.js';
import { eventText, waUrl, mapLink } from '../message.js';

const MAX_REMINDERS = 5;

export function eventRoutes({ db, config, now }) {
  const r = Router();

  const getEvent = (id) => db.prepare('SELECT * FROM events WHERE id = ?').get(Number(id));
  const isRecipient = (eventId, personId) =>
    !!db.prepare('SELECT 1 FROM event_recipients WHERE event_id = ? AND person_id = ?').get(eventId, personId);
  // The one privacy rule: public, mine, or sent to me. No exception for the owner.
  const canSee = (ev, user) => ev.visibility === 'public' || ev.creator_id === user.id || isRecipient(ev.id, user.id);

  // A hidden event answers exactly like a missing one.
  const visibleEvent = (req) => {
    const ev = getEvent(req.params.id);
    if (!ev || !canSee(ev, req.user)) throw new HttpError(404, 'المناسبة غير موجودة');
    return ev;
  };
  const ownEvent = (req) => {
    const ev = visibleEvent(req);
    if (ev.creator_id !== req.user.id) throw new HttpError(403, 'هذه المناسبة ليست لك');
    return ev;
  };

  function parseFields(body, base = {}) {
    const out = { ...base };
    if (body.title !== undefined || !base.title) {
      if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 120) throw new HttpError(400, 'اكتب عنوان المناسبة');
      out.title = body.title.trim();
    }
    if (body.starts_at !== undefined || !base.starts_at) {
      const d = new Date(body.starts_at);
      if (typeof body.starts_at !== 'string' || Number.isNaN(d.getTime())) throw new HttpError(400, 'حدد تاريخ ووقت المناسبة');
      out.starts_at = d.toISOString();
    }
    for (const key of ['description', 'place_name', 'map_url']) {
      if (body[key] !== undefined) {
        if (typeof body[key] !== 'string' || body[key].length > 2000) throw new HttpError(400, 'نص غير صالح');
        out[key] = body[key].trim();
      } else if (out[key] === undefined) out[key] = '';
    }
    if (out.map_url && !/^https:\/\//i.test(out.map_url)) throw new HttpError(400, 'رابط الخريطة يجب أن يبدأ بـ https://');
    if (body.lat !== undefined || body.lng !== undefined) {
      if (body.lat == null || body.lng == null) {
        out.lat = null;
        out.lng = null;
      } else {
        const lat = Number(body.lat);
        const lng = Number(body.lng);
        if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) throw new HttpError(400, 'إحداثيات الموقع غير صحيحة');
        out.lat = lat;
        out.lng = lng;
      }
    } else if (out.lat === undefined) {
      out.lat = null;
      out.lng = null;
    }
    return out;
  }

  // People and regions -> the approved people they stand for right now.
  function expandRecipients(body, creatorId) {
    const ids = new Set();
    const personIds = Array.isArray(body.person_ids) ? body.person_ids.map(Number) : [];
    const regionIds = Array.isArray(body.region_ids) ? body.region_ids.map(Number) : [];
    const approved = db.prepare("SELECT 1 FROM people WHERE id = ? AND status = 'approved'");
    for (const id of personIds) if (approved.get(id)) ids.add(id);
    // a main region stands for everyone in it and in its governorates
    const inRegion = db.prepare(
      `SELECT id FROM people WHERE status = 'approved'
          AND (region_id = ?1 OR region_id IN (SELECT id FROM regions WHERE parent_id = ?1))`,
    );
    for (const rid of regionIds) for (const p of inRegion.all(rid)) ids.add(p.id);
    ids.delete(creatorId);
    return [...ids];
  }

  function parseReminders(list, startsAt) {
    if (!Array.isArray(list)) throw new HttpError(400, 'التذكيرات غير صالحة');
    if (list.length > MAX_REMINDERS) throw new HttpError(400, `الحد الأقصى ${MAX_REMINDERS} تذكيرات`);
    return list.map((item) => {
      if (item && Number.isInteger(item.offset_minutes) && item.offset_minutes > 0)
        return { offset_minutes: item.offset_minutes, at: new Date(new Date(startsAt).getTime() - item.offset_minutes * 60000).toISOString() };
      const d = new Date(item?.at);
      if (typeof item?.at !== 'string' || Number.isNaN(d.getTime())) throw new HttpError(400, 'وقت التذكير غير صالح');
      return { offset_minutes: null, at: d.toISOString() };
    });
  }

  function saveReminders(eventId, list) {
    db.prepare('DELETE FROM reminders WHERE event_id = ?').run(eventId);
    const ins = db.prepare('INSERT INTO reminders (event_id, offset_minutes, at) VALUES (?,?,?)');
    for (const rem of list) ins.run(eventId, rem.offset_minutes, rem.at);
  }

  function present(ev, user) {
    const mine = ev.creator_id === user.id;
    const out = {
      id: ev.id,
      title: ev.title,
      description: ev.description,
      starts_at: ev.starts_at,
      place_name: ev.place_name,
      lat: ev.lat,
      lng: ev.lng,
      map_url: ev.map_url,
      map_link: mapLink(ev),
      visibility: ev.visibility,
      creator_id: ev.creator_id,
      creator_name: db.prepare('SELECT name FROM people WHERE id = ?').get(ev.creator_id).name,
      mine,
      can_delete: mine || (user.role === 'owner' && ev.visibility === 'public'),
    };
    if (mine) {
      out.recipients = db
        .prepare('SELECT p.id, p.name FROM event_recipients er JOIN people p ON p.id = er.person_id WHERE er.event_id = ? ORDER BY p.name')
        .all(ev.id);
      out.reminders = db.prepare('SELECT id, offset_minutes, at, fired_at FROM reminders WHERE event_id = ? ORDER BY at').all(ev.id);
    }
    return out;
  }

  r.get('/events', requireUser, (req, res) => {
    const rows = db
      .prepare(
        `SELECT e.* FROM events e
          WHERE e.visibility = 'public' OR e.creator_id = ?1
             OR EXISTS (SELECT 1 FROM event_recipients er WHERE er.event_id = e.id AND er.person_id = ?1)
          ORDER BY e.starts_at`,
      )
      .all(req.user.id);
    res.json(rows.map((ev) => present(ev, req.user)));
  });

  r.post('/events', requireUser, (req, res) => {
    const f = parseFields(req.body);
    if (!['public', 'private'].includes(req.body.visibility)) throw new HttpError(400, 'اختر: عامة أو خاصة');
    const recipients = req.body.visibility === 'private' ? expandRecipients(req.body, req.user.id) : [];
    if (req.body.visibility === 'private' && !recipients.length) throw new HttpError(400, 'اختر مستلمًا واحدًا على الأقل');
    const reminders = parseReminders(req.body.reminders || [], f.starts_at);

    const ev = tx(db, () => {
      const out = db
        .prepare(
          `INSERT INTO events (creator_id, title, description, starts_at, place_name, lat, lng, map_url, visibility, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(req.user.id, f.title, f.description, f.starts_at, f.place_name, f.lat, f.lng, f.map_url, req.body.visibility, now().toISOString());
      const id = Number(out.lastInsertRowid);
      const ins = db.prepare('INSERT INTO event_recipients (event_id, person_id) VALUES (?,?)');
      for (const pid of recipients) ins.run(id, pid);
      saveReminders(id, reminders);
      const created = getEvent(id);
      notify(db, audience(db, created), { event_id: id, type: 'invite', title: `دعوة من ${req.user.name}: ${f.title}` }, now());
      return created;
    });
    res.status(201).json(present(ev, req.user));
  });

  r.get('/events/:id', requireUser, (req, res) => res.json(present(visibleEvent(req), req.user)));

  r.patch('/events/:id', requireUser, (req, res) => {
    const ev = ownEvent(req);
    if (req.body.visibility !== undefined && req.body.visibility !== ev.visibility)
      throw new HttpError(400, 'لا يمكن تغيير نوع المناسبة بعد إرسالها. احذفها وأنشئ مناسبة جديدة');
    const f = parseFields(req.body, ev);
    const changedWhenWhere =
      f.starts_at !== ev.starts_at || f.place_name !== ev.place_name || f.lat !== ev.lat || f.lng !== ev.lng || f.map_url !== ev.map_url;
    const newRecipients =
      ev.visibility === 'private' && (req.body.person_ids !== undefined || req.body.region_ids !== undefined)
        ? expandRecipients(req.body, req.user.id)
        : null;
    if (newRecipients && !newRecipients.length) throw new HttpError(400, 'اختر مستلمًا واحدًا على الأقل');
    const reminders = req.body.reminders !== undefined ? parseReminders(req.body.reminders, f.starts_at) : null;

    tx(db, () => {
      db.prepare('UPDATE events SET title=?, description=?, starts_at=?, place_name=?, lat=?, lng=?, map_url=? WHERE id=?').run(
        f.title, f.description, f.starts_at, f.place_name, f.lat, f.lng, f.map_url, ev.id,
      );
      const before = new Set(audience(db, ev));
      let added = [];
      if (newRecipients) {
        const keep = new Set(newRecipients);
        added = newRecipients.filter((id) => !before.has(id));
        for (const id of before)
          if (!keep.has(id)) {
            db.prepare('DELETE FROM event_recipients WHERE event_id = ? AND person_id = ?').run(ev.id, id);
            db.prepare('DELETE FROM wa_marks WHERE event_id = ? AND person_id = ?').run(ev.id, id);
            before.delete(id);
          }
        const ins = db.prepare('INSERT INTO event_recipients (event_id, person_id) VALUES (?,?)');
        for (const id of added) ins.run(ev.id, id);
        notify(db, added, { event_id: ev.id, type: 'invite', title: `دعوة من ${req.user.name}: ${f.title}` }, now());
      }
      if (reminders) saveReminders(ev.id, reminders);
      else if (f.starts_at !== ev.starts_at) {
        // "a day before" follows the event to its new time
        const rows = db.prepare('SELECT id, offset_minutes FROM reminders WHERE event_id = ? AND offset_minutes IS NOT NULL').all(ev.id);
        for (const row of rows) {
          const at = new Date(new Date(f.starts_at).getTime() - row.offset_minutes * 60000).toISOString();
          db.prepare('UPDATE reminders SET at = ?, fired_at = CASE WHEN ? > ? THEN NULL ELSE fired_at END WHERE id = ?').run(
            at, at, now().toISOString(), row.id,
          );
        }
      }
      if (changedWhenWhere) {
        db.prepare('DELETE FROM wa_marks WHERE event_id = ?').run(ev.id);
        notify(db, [...before], { event_id: ev.id, type: 'update', title: `تغيّر موعد أو مكان المناسبة: ${f.title}` }, now());
      }
    });
    res.json(present(getEvent(ev.id), req.user));
  });

  r.delete('/events/:id', requireUser, (req, res) => {
    const ev = visibleEvent(req);
    const allowed = ev.creator_id === req.user.id || (req.user.role === 'owner' && ev.visibility === 'public');
    if (!allowed) throw new HttpError(403, 'هذه المناسبة ليست لك');
    tx(db, () => deleteEvent(db, ev, now()));
    res.json({ ok: true });
  });

  // Sends the in-app notice again and clears the WhatsApp ticks, so the
  // sender can go through the list once more.
  r.post('/events/:id/resend', requireUser, (req, res) => {
    const ev = ownEvent(req);
    tx(db, () => {
      db.prepare('DELETE FROM wa_marks WHERE event_id = ?').run(ev.id);
      notify(db, audience(db, ev), { event_id: ev.id, type: 'resend', title: `تذكير من ${req.user.name}: ${ev.title}` }, now());
    });
    res.json({ ok: true });
  });

  r.get('/events/:id/send-list', requireUser, (req, res) => {
    const ev = ownEvent(req);
    const heading = req.query.kind === 'reminder' ? 'تذكير' : 'دعوة';
    const text = eventText(ev, req.user.name, config, heading);
    const ids = audience(db, ev);
    const rows = ids.length
      ? db
          .prepare(
            `SELECT p.id AS person_id, p.name, ${REGION_NAME}, m.sent_at,
                    (SELECT phone FROM phones WHERE person_id = p.id AND status = 'approved' ORDER BY is_primary DESC, id LIMIT 1) AS phone
               FROM people p ${REGION_JOIN}
               LEFT JOIN wa_marks m ON m.person_id = p.id AND m.event_id = ?
              WHERE p.id IN (${ids.map(() => '?').join(',')}) ORDER BY region_name, p.name`,
          )
          .all(ev.id, ...ids)
      : [];
    res.json({
      text,
      share_url: waUrl('', text),
      recipients: rows.filter((p) => p.phone).map((p) => ({ ...p, wa_url: waUrl(p.phone, text) })),
    });
  });

  r.post('/events/:id/send-list/:personId', requireUser, (req, res) => {
    const ev = ownEvent(req);
    const pid = Number(req.params.personId);
    if (!audience(db, ev).includes(pid)) throw new HttpError(404, 'ليس من المستلمين');
    if (req.body.sent === false) db.prepare('DELETE FROM wa_marks WHERE event_id = ? AND person_id = ?').run(ev.id, pid);
    else db.prepare('INSERT OR REPLACE INTO wa_marks (event_id, person_id, sent_at) VALUES (?,?,?)').run(ev.id, pid, now().toISOString());
    res.json({ ok: true });
  });

  return r;
}
