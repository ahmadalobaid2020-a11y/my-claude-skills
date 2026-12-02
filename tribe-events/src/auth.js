import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { HttpError } from './db.js';

const SESSION_DAYS = 30;

export function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, Buffer.from(salt, 'hex'), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('hex');

export function createSession(db, personId, now) {
  const token = newToken();
  const expires = new Date(now.getTime() + SESSION_DAYS * 864e5).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, person_id, expires_at) VALUES (?,?,?)').run(sha(token), personId, expires);
  return token;
}

export function sessionCookie(token, secure) {
  const maxAge = token ? SESSION_DAYS * 86400 : 0;
  return `sid=${token || ''}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

// Attaches req.user when the session is valid and the account is still active.
export function loadUser(db, now) {
  return (req, _res, next) => {
    const token = readCookie(req, 'sid');
    if (token) {
      const row = db
        .prepare(
          `SELECT p.id, p.name, p.role, p.region_id, p.status, p.account
             FROM sessions s JOIN people p ON p.id = s.person_id
            WHERE s.token_hash = ? AND s.expires_at > ?`,
        )
        .get(sha(token), now().toISOString());
      if (row && row.account === 'active' && row.status === 'approved') {
        req.user = row;
        req.sessionToken = token;
      }
    }
    next();
  };
}

export function requireUser(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'سجّل الدخول أولًا');
  next();
}

export function requireOwner(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'سجّل الدخول أولًا');
  if (req.user.role !== 'owner') throw new HttpError(403, 'هذا الإجراء لصاحب التطبيق فقط');
  next();
}
