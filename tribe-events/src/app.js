import express from 'express';
import { fileURLToPath } from 'node:url';
import { HttpError } from './db.js';
import { loadUser } from './auth.js';
import { authRoutes } from './routes/auth.js';
import { peopleRoutes } from './routes/people.js';
import { eventRoutes } from './routes/events.js';
import { shareRoutes } from './routes/share.js';

export function createApp({ db, config, now = () => new Date() }) {
  const app = express();
  const ctx = { db, config, now };
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    // JSON-only writes: a plain cross-site form cannot reach these routes.
    // A file upload is the one exception: a browser cannot send image or PDF bytes cross-site without a preflight.
    const json = (req.headers['content-type'] || '').startsWith('application/json');
    const upload = req.method === 'PUT' && req.path.endsWith('/attachment');
    if (['POST', 'PATCH', 'PUT'].includes(req.method) && !json && !upload) return next(new HttpError(415, 'طلب غير صالح'));
    if (!upload) req.body ??= {};
    next();
  });
  app.use('/api', loadUser(db, now), authRoutes(ctx), peopleRoutes(ctx), eventRoutes(ctx));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'غير موجود')));
  app.use('/a', shareRoutes(ctx));
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status === 500) console.error(err);
    const message = status === 500 ? 'حدث خطأ في الخادم' : err.type === 'entity.too.large' ? 'الملف أكبر من 5 ميجابايت' : err.message;
    res.status(status).json({ error: message });
  });
  return app;
}
