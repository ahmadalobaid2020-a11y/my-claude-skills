import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
-- parent_id NULL: a main region. Otherwise a governorate inside that region.
CREATE TABLE IF NOT EXISTS regions (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id INTEGER REFERENCES regions(id) ON DELETE CASCADE
);
-- status: is the person in the directory. account: can the person sign in.
CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  region_id INTEGER REFERENCES regions(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved')),
  account TEXT NOT NULL DEFAULT 'none' CHECK (account IN ('none','pending','active')),
  password_hash TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS phones (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  phone TEXT NOT NULL UNIQUE,
  is_primary INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reset_tokens (
  token_hash TEXT PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  creator_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  starts_at TEXT NOT NULL,
  place_name TEXT NOT NULL DEFAULT '',
  lat REAL,
  lng REAL,
  map_url TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL CHECK (visibility IN ('public','private')),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS event_recipients (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, person_id)
);
-- which recipients the sender already messaged on WhatsApp
CREATE TABLE IF NOT EXISTS wa_marks (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  sent_at TEXT NOT NULL,
  PRIMARY KEY (event_id, person_id)
);
CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  offset_minutes INTEGER,
  at TEXT NOT NULL,
  fired_at TEXT
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  read_at TEXT
);
-- one image or PDF per event: the invitation card, or extra details
CREATE TABLE IF NOT EXISTS attachments (
  event_id INTEGER PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  token TEXT -- whoever holds it may open the file without signing in
);
CREATE INDEX IF NOT EXISTS idx_notifications_person ON notifications(person_id, id);
CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders(fired_at, at);
`;

export function openDb(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  migrateRegions(db);
  db.exec(SCHEMA);
  // attachments saved before share links existed get the column; they get a link when re-uploaded
  if (!db.prepare("SELECT 1 FROM pragma_table_info('attachments') WHERE name = 'token'").get()) db.exec('ALTER TABLE attachments ADD COLUMN token TEXT');
  return db;
}

// Databases created before governorates existed have a flat regions table
// with a unique name. Rebuild it so a governorate may share its region's name.
function migrateRegions(db) {
  const cols = db.prepare("SELECT name FROM pragma_table_info('regions')").all();
  if (!cols.length || cols.some((c) => c.name === 'parent_id')) return;
  db.exec(`PRAGMA foreign_keys = OFF;
    BEGIN;
    CREATE TABLE regions_new (id INTEGER PRIMARY KEY, name TEXT NOT NULL, parent_id INTEGER REFERENCES regions(id) ON DELETE CASCADE);
    INSERT INTO regions_new (id, name) SELECT id, name FROM regions;
    DROP TABLE regions;
    ALTER TABLE regions_new RENAME TO regions;
    COMMIT;
    PRAGMA foreign_keys = ON;`);
}

// Fills a brand-new database with the Saudi regions. Does nothing once anyone has registered.
export function seedRegions(db, data) {
  if (db.prepare('SELECT 1 FROM regions').get() || db.prepare('SELECT 1 FROM people').get()) return false;
  tx(db, () => {
    const ins = db.prepare('INSERT INTO regions (name, parent_id) VALUES (?, ?)');
    for (const [region, governorates] of Object.entries(data)) {
      const id = ins.run(region, null).lastInsertRowid;
      for (const g of governorates) ins.run(g, id);
    }
  });
  return true;
}

// For queries over "people p": the region as "region، governorate".
export const REGION_JOIN = 'LEFT JOIN regions r ON r.id = p.region_id LEFT JOIN regions pr ON pr.id = r.parent_id';
export const REGION_NAME = "CASE WHEN pr.id IS NULL THEN r.name ELSE pr.name || '، ' || r.name END AS region_name";

export function tx(db, fn) {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
