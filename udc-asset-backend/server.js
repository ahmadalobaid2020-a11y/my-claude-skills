'use strict';

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const nodemailer = require('nodemailer');
const XLSX = require('xlsx');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');
const XLSX_PATH = path.join(DATA_DIR, 'network-ids.xlsx');
const TXT_PATH = path.join(DATA_DIR, 'network-ids.txt');
const JSON_PATH = path.join(DATA_DIR, 'network-ids.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM,
  MAIL_TO,
  PORT
} = process.env;

const mailConfigured = SMTP_HOST && SMTP_USER && SMTP_PASS && MAIL_TO;
const testMode = String(process.env.MAIL_MODE).toLowerCase() === 'test';

let transporter = mailConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: String(SMTP_SECURE).toLowerCase() === 'true', // true for 465, false for 587
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    })
  : null;

// Demo/test mode: create a throwaway Ethereal account at startup so the full
// send pipeline can be exercised without real credentials. Mail is NOT delivered
// to a real inbox — a preview URL is returned instead.
async function initTestTransport() {
  if (transporter || !testMode) return;
  try {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    console.log('MAIL_MODE=test: using Ethereal test SMTP (preview URLs, no real delivery).');
  } catch (e) {
    console.warn('MAIL_MODE=test: could not create a test account (no network access?): ' + e.message);
    console.warn('Logins will still be recorded; email stays disabled.');
  }
}

function loadLog() {
  try {
    return JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')) || [];
  } catch (e) {
    return [];
  }
}

function saveFiles(log) {
  // JSON (source of truth)
  fs.writeFileSync(JSON_PATH, JSON.stringify(log, null, 2));

  // XLSX
  const worksheet = XLSX.utils.json_to_sheet(log);
  worksheet['!cols'] = [{ wch: 22 }, { wch: 16 }, { wch: 22 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Network IDs');
  XLSX.writeFile(workbook, XLSX_PATH);

  // TXT
  let text = 'UDC Asset — Network IDs Login Log\n';
  text += '=====================================\n\n';
  log.forEach((r, i) => {
    text += (i + 1) + '. Username: ' + r.Username + '\n';
    text += '   Badge No: ' + r['Badge No'] + '\n';
    text += '   Timestamp: ' + r.Timestamp + '\n\n';
  });
  fs.writeFileSync(TXT_PATH, text);
  return text;
}

async function sendEmail(latest, text) {
  if (!transporter) {
    return { sent: false, reason: 'SMTP not configured' };
  }
  const subject = `UDC Asset login — ${latest.Username} (Badge ${latest['Badge No']})`;
  const info = await transporter.sendMail({
    from: MAIL_FROM || SMTP_USER || 'udc-asset@example.com',
    to: MAIL_TO || 'ahmadalobaid2020@gmail.com',
    subject,
    text,
    attachments: [
      { filename: 'network-ids.xlsx', path: XLSX_PATH },
      { filename: 'network-ids.txt', path: TXT_PATH }
    ]
  });
  const preview = nodemailer.getTestMessageUrl(info);
  return { sent: true, preview: preview || null };
}

app.post('/api/login', async (req, res) => {
  const username = (req.body.username || '').toString().trim();
  const badge = (req.body.badge || '').toString().trim();

  if (!username || !badge) {
    return res.status(400).json({ ok: false, error: 'username and badge are required' });
  }

  const record = {
    Username: username,
    'Badge No': badge,
    Timestamp: new Date().toLocaleString()
  };

  const log = loadLog();
  log.push(record);

  let text;
  try {
    text = saveFiles(log);
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'Failed to save log: ' + e.message });
  }

  try {
    const result = await sendEmail(record, text);
    return res.json({ ok: true, emailed: result.sent, reason: result.reason || null, preview: result.preview || null, count: log.length });
  } catch (e) {
    // Record is saved even if the email fails.
    return res.json({ ok: true, emailed: false, reason: e.message, count: log.length });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mailConfigured: !!transporter });
});

const listenPort = Number(PORT) || 3000;
initTestTransport().finally(() => {
  app.listen(listenPort, () => {
    console.log(`UDC Asset backend running on http://localhost:${listenPort}`);
    console.log(`Email sending: ${transporter ? 'ENABLED' : 'DISABLED (configure .env)'}`);
  });
});
