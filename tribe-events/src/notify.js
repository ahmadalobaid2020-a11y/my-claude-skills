export function notify(db, personIds, { event_id = null, type, title, body = '' }, now) {
  const stmt = db.prepare(
    'INSERT INTO notifications (person_id, event_id, type, title, body, created_at) VALUES (?,?,?,?,?,?)',
  );
  const at = now.toISOString();
  for (const id of new Set(personIds)) stmt.run(id, event_id, type, title, body, at);
}

// Everyone an event is addressed to, without its creator.
export function audience(db, event) {
  const rows =
    event.visibility === 'public'
      ? db.prepare("SELECT id FROM people WHERE status = 'approved' AND id != ?").all(event.creator_id)
      : db.prepare('SELECT person_id AS id FROM event_recipients WHERE event_id = ?').all(event.id);
  return rows.map((r) => r.id);
}

// Deletes an event and tells everyone it was addressed to.
export function deleteEvent(db, event, now) {
  notify(db, audience(db, event), { type: 'cancel', title: `أُلغيت المناسبة: ${event.title}` }, now);
  db.prepare('DELETE FROM events WHERE id = ?').run(event.id);
}
