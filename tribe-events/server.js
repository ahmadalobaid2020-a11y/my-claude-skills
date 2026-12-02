import { mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { openDb, seedRegions } from './src/db.js';
import { SAUDI_REGIONS } from './src/regions-data.js';
import { createApp } from './src/app.js';
import { processDue } from './src/reminders.js';

if (existsSync('.env')) process.loadEnvFile('.env');

const env = process.env;
const config = {
  ownerPhone: env.OWNER_PHONE || '',
  cc: env.DEFAULT_COUNTRY_CODE || '966',
  timeZone: env.TIMEZONE || 'Asia/Riyadh',
  baseUrl: (env.BASE_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/+$/, ''),
  mapsKey: env.GOOGLE_MAPS_API_KEY || '',
};
const dbPath = env.DB_PATH || 'data/tribe.db';
mkdirSync(dirname(dbPath), { recursive: true });
const db = openDb(dbPath);
if (seedRegions(db, SAUDI_REGIONS)) console.log('أُضيفت مناطق المملكة ومحافظاتها');

const port = Number(env.PORT || 3000);
createApp({ db, config }).listen(port, () => console.log(`تطبيق المناسبات يعمل على ${config.baseUrl}`));

const tick = () => {
  try {
    processDue(db, new Date());
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
  } catch (e) {
    console.error('reminder check failed', e);
  }
};
tick();
setInterval(tick, 30_000);
