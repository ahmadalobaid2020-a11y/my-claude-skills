import { notify, audience } from './notify.js';
import { tx } from './db.js';

// Fires every reminder whose time has come. Returns how many notified people.
export function processDue(db, now) {
  const nowIso = now.toISOString();
  const due = db
    .prepare(
      `SELECT r.id AS reminder_id, e.* FROM reminders r JOIN events e ON e.id = r.event_id
        WHERE r.fired_at IS NULL AND r.at <= ?`,
    )
    .all(nowIso);
  let fired = 0;
  for (const row of due) {
    tx(db, () => {
      db.prepare('UPDATE reminders SET fired_at = ? WHERE id = ?').run(nowIso, row.reminder_id);
      if (row.starts_at <= nowIso) return; // the event already started: nothing to remind of
      notify(db, audience(db, row), { event_id: row.id, type: 'reminder', title: `تذكير: ${row.title}` }, now);
      notify(
        db,
        [row.creator_id],
        {
          event_id: row.id,
          type: 'reminder_sender',
          title: `حان موعد التذكير بمناسبتك: ${row.title}`,
          body: 'وصل التذكير للمدعوين داخل التطبيق. افتح قائمة الإرسال لتذكيرهم على الواتساب.',
        },
        now,
      );
      fired++;
    });
  }
  return fired;
}
