import { Router } from 'express';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The link inside the WhatsApp message. The long random token is the only key:
// it opens the attachment and nothing else about the event.
export function shareRoutes({ db, config }) {
  const r = Router();
  const find = (token) =>
    /^[a-f0-9]{64}$/.test(token)
      ? db.prepare('SELECT a.name, a.mime, a.data, e.title FROM attachments a JOIN events e ON e.id = a.event_id WHERE a.token = ?').get(token)
      : null;
  const sendFile = (res, file) => {
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    res.end(Buffer.from(file.data));
  };

  r.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'private, max-age=300');
    next();
  });

  r.get('/:token/file', (req, res) => {
    const file = find(req.params.token);
    if (!file) return res.status(404).type('text/plain; charset=utf-8').send('الرابط غير صالح');
    sendFile(res, file);
  });

  // A PDF opens directly. An image gets a small page, so WhatsApp can show its preview under the message.
  r.get('/:token', (req, res) => {
    const file = find(req.params.token);
    if (!file) return res.status(404).type('text/plain; charset=utf-8').send('الرابط غير صالح أو استُبدل المرفق');
    if (file.mime === 'application/pdf') return sendFile(res, file);
    const src = `${config.baseUrl}/a/${req.params.token}/file`;
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");
    res.type('html').send(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>${esc(file.title)}</title>
<meta property="og:title" content="${esc(file.title)}" />
<meta property="og:type" content="website" />
<meta property="og:image" content="${esc(src)}" />
<style>body{margin:0;background:#0e1512;color:#fff;font:1rem/1.6 'Segoe UI',Tahoma,sans-serif;text-align:center}h1{font-size:1.2rem;margin:1rem}img{display:block;max-width:100%;height:auto;margin:0 auto}</style>
</head>
<body><h1>${esc(file.title)}</h1><img src="/a/${req.params.token}/file" alt="${esc(file.name)}" /></body>
</html>`);
  });

  return r;
}
