# UDC Asset — Login Backend

Small Node/Express service for the UDC Asset login page. On each login it records
**Username + Badge No + timestamp**, appends to a persistent log on disk
(`data/network-ids.xlsx`, `.txt`, `.json`), and **automatically emails** the files
as attachments via SMTP.

## Setup

```bash
cd udc-asset-backend
npm install
cp .env.example .env     # then edit .env with your real SMTP credentials
npm start
```

Open http://localhost:3000

## Configuration (`.env`)

| Variable      | Meaning                                              |
|---------------|------------------------------------------------------|
| `SMTP_HOST`   | SMTP server host (e.g. `smtp.gmail.com`)             |
| `SMTP_PORT`   | `587` (STARTTLS) or `465` (SSL)                      |
| `SMTP_SECURE` | `true` for port 465, `false` for 587                |
| `SMTP_USER`   | SMTP login                                           |
| `SMTP_PASS`   | SMTP password / App Password                         |
| `MAIL_FROM`   | From address (defaults to `SMTP_USER`)              |
| `MAIL_TO`     | Recipient of the login records                       |
| `PORT`        | Port the server listens on (default 3000)            |

> For Gmail, enable 2-Step Verification and create an **App Password**; use that as `SMTP_PASS`.

If SMTP is not configured, logins are still recorded to disk — only the email is skipped.

## Endpoints

- `POST /api/login` — body `{ "username": "...", "badge": "..." }`; records and emails.
- `GET /api/health` — reports whether email is configured.

## Notes

- `.env` and `data/` are git-ignored (credentials and collected records stay local).
- The email includes both `network-ids.xlsx` and `network-ids.txt` as attachments.
