# Tribe Events App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web app where tribe members keep a phone directory by region and send events (private or public) in-app and by WhatsApp links, with a Google Maps location and reminders.

**Architecture:** One Node.js process: an Express JSON API over a single SQLite file, serving a no-build Arabic RTL single-page frontend from `public/`. A 30-second timer fires due reminders from the database. All permission checks live in the API.

**Tech Stack:** Node.js 22 (`node:sqlite`, `node:crypto` scrypt, `node:test`), Express 5, plain HTML/CSS/JS.

**Spec:** `docs/superpowers/specs/2026-12-02-tribe-events-design.md`

## Global Constraints

- Everything lives in `tribe-events/`. Only runtime dependency: `express`.
- Passwords hashed with scrypt (the spec says bcrypt; scrypt is the built-in equivalent and avoids a native dependency).
- Settings from environment / `.env`: `PORT` (3000), `DB_PATH` (`data/tribe.db`), `OWNER_PHONE`, `DEFAULT_COUNTRY_CODE` (`966`), `TIMEZONE` (`Asia/Riyadh`), `BASE_URL` (`http://localhost:3000`), `GOOGLE_MAPS_API_KEY`.
- Phones stored as international digits without `+`. Times stored as UTC ISO strings.
- A private event is visible only to its creator and its recipients, the owner included in that rule.
- UI text Arabic, `dir="rtl"`, mobile first.

## Review Focus

1. Phone typed with Arabic-Indic digits, spaces, `+`, `00` or a leading `0` must normalize to one stored form (test in Task 1).
2. Registering a number the owner already added must not create a duplicate and must not grant access before approval (Task 2).
3. A recipient removed from a private event must lose access to it at once (Task 3).
4. A reminder whose event has already started must not notify anyone (Task 4).
5. A member calling owner-only or other-member endpoints directly must get 403, not just a hidden button (Tasks 2 and 3).

---

## File Structure

- `server.js` — reads settings, opens the database, starts the app and the reminder timer.
- `src/db.js` — schema and `openDb(path)`, `tx(db, fn)`.
- `src/phone.js` — `normalizePhone(input, cc) -> string|null`.
- `src/auth.js` — `hashPassword`, `verifyPassword`, sessions, `requireUser`, `requireOwner`.
- `src/notify.js` — `notify(db, personIds, {event_id, type, title, body}, now)`.
- `src/message.js` — `eventText(event, creatorName, config)`, `waUrl(phone, text)`, `mapLink(event)`.
- `src/reminders.js` — `processDue(db, now) -> number`.
- `src/routes/auth.js`, `src/routes/people.js`, `src/routes/events.js` — the API.
- `src/app.js` — `createApp({db, config, now})`.
- `public/index.html`, `public/styles.css`, `public/app.js` — the frontend.
- `test/*.test.js` — API tests through HTTP on an ephemeral port.

### Task 1: Foundation and accounts

- [ ] Tests: phone normalization table; first registrant becomes owner; a later registrant cannot log in until approved; wrong password rejected; login rate limit.
- [ ] Implement `db.js`, `phone.js`, `auth.js`, `app.js`, `routes/auth.js` (`register`, `login`, `logout`, `me`, `reset`, `config`).
- [ ] `npm test` passes; commit.

### Task 2: Directory, regions and owner controls

- [ ] Tests: member adds an extra number and it stays hidden until approved; member cannot touch another member's number (403); owner adds, edits, deletes people; claim of an owner-added number needs approval and inherits earlier invitations; reset link works once.
- [ ] Implement `routes/people.js`.
- [ ] `npm test` passes; commit.

### Task 3: Events, privacy and notifications

- [ ] Tests: private event seen by creator and recipients only, not by owner or other members (list and direct fetch); region targeting expands to current approved members; public event seen by all; only the creator edits; owner deletes public only; removing a recipient removes access; time change sends an update notice; delete sends a cancel notice.
- [ ] Implement `notify.js`, `routes/events.js`.
- [ ] `npm test` passes; commit.

### Task 4: WhatsApp send list, resend and reminders

- [ ] Tests: send list has one `wa.me/<phone>?text=` link per recipient with title, time, place and map link; marks persist; resend clears marks and notifies again; due reminder notifies recipients and creator once; reminder for a started event is skipped; offset reminders move when the time changes.
- [ ] Implement `message.js`, `reminders.js`, the send-list and resend routes.
- [ ] `npm test` passes; commit.

### Task 5: Frontend

- [ ] Build the single-page app: sign in / register / reset, events list and detail, event form with recipient picker and map picker, send list, directory, notifications, profile, owner panel.
- [ ] Drive the main flows in a real browser (register, approve, create private event, recipient sees it, outsider does not, send list, reminder) and fix what breaks.
- [ ] Write `README.md` (Arabic) and `.env.example`; commit.
