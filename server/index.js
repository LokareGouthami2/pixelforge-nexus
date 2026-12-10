import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { ZodError, z } from 'zod';
import { fileURLToPath } from 'node:url';
import { db, migrate } from './database/db.js';
import { seed } from './database/seed.js';
import { bootstrap } from './database/bootstrap.js';
import {
  authenticate,
  login,
  logout,
  fail,
  allowedProjects,
} from './security.js';
import resources, { id } from './resources.js';
import analytics from './services/analytics.js';
import ai from './services/ai.js';

const app = express();
const production = process.env.NODE_ENV === 'production';
const configuredOrigin = process.env.CLIENT_URL
  ? new URL(process.env.CLIENT_URL).origin
  : null;
const port = z.coerce
  .number()
  .int()
  .min(1)
  .max(65535)
  .parse(process.env.PORT || 5000);
if (
  production &&
  process.env.DEMO_MODE === 'true' &&
  process.env.DEMO_READ_ONLY !== 'true'
)
  throw new Error('Production demo requires DEMO_READ_ONLY=true');
if (production) app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'style-src': [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
        ],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'upgrade-insecure-requests': production ? [] : null,
      },
    },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
  }),
);
app.use(
  cors({
    origin: (origin, done) =>
      done(null, Boolean(configuredOrigin && configuredOrigin === origin)),
    credentials: true,
  }),
);
app.use(express.json({ limit: '64kb' }));
app.use(
  '/api',
  rateLimit({
    windowMs: 60000,
    limit: 250,
    message: { error: 'Too many requests. Please try again shortly.' },
  }),
);
app.use('/api', (req, _res, next) => {
  const origin = req.get('origin'),
    host = req.get('host');
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    origin &&
    origin !== configuredOrigin &&
    new URL(origin).host !== host
  )
    throw fail(403, 'Request origin is not allowed.');
  next();
});
app.get('/api/health', async (_req, res) => {
  await db.query('SELECT 1');
  res.json({ data: { status: 'ok', database: 'ok' } });
});
app.get('/api/auth/demo', (_req, res) =>
  res.json({
    data: {
      enabled: process.env.DEMO_MODE === 'true',
      readOnly: process.env.DEMO_READ_ONLY === 'true',
    },
  }),
);
app.post(
  '/api/auth/login',
  rateLimit({
    windowMs: 15 * 60000,
    limit: 12,
    skipSuccessfulRequests: true,
    message: { error: 'Too many login attempts. Try again in 15 minutes.' },
  }),
  login,
);
app.use('/api', authenticate);
app.get('/api/auth/me', (req, res) => res.json({ data: req.user }));
app.post('/api/auth/logout', logout);
app.use('/api', (req, _res, next) => {
  if (
    process.env.DEMO_READ_ONLY === 'true' &&
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    !req.path.startsWith('/notifications') &&
    req.path !== '/settings'
  )
    throw fail(403, 'This public demo is read-only.');
  next();
});
app.get('/api/settings', async (req, res) => {
  const {
    rows: [row],
  } = await db.query('SELECT theme FROM user_settings WHERE user_id=$1', [
    req.user.id,
  ]);
  res.json({ data: row || { theme: 'dark' } });
});
app.patch('/api/settings', async (req, res) => {
  const { theme } = z
    .strictObject({ theme: z.enum(['dark', 'light']) })
    .parse(req.body);
  await db.query(
    'INSERT INTO user_settings(user_id,theme) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET theme=excluded.theme,updated_at=now()',
    [req.user.id, theme],
  );
  res.json({ data: { theme } });
});
app.get('/api/notifications', async (req, res) => {
  const projects = await allowedProjects(req.user);
  await db.query(
    `INSERT INTO notifications(user_id,message,href,event_key)
    SELECT $1,CASE WHEN t.due_date < current_date THEN 'Overdue: ' ELSE 'Deadline approaching: ' END||t.title,
      '/workspace/tasks?id='||t.id,'deadline:'||t.id||':'||t.due_date||':'||(t.due_date < current_date)
    FROM tasks t WHERE t.assignee_id=$2 AND t.project_id=ANY($3::int[]) AND t.status NOT IN ('Done','Backlog') AND t.due_date<=current_date+3 ON CONFLICT DO NOTHING`,
    [req.user.id, req.user.employee_id, projects],
  );
  const { rows } = await db.query(
    'SELECT * FROM notifications WHERE user_id=$1 ORDER BY id DESC LIMIT 100',
    [req.user.id],
  );
  res.json({ data: rows });
});
app.patch('/api/notifications', async (req, res) => {
  const parsed = z.strictObject({ id: id.optional() }).parse(req.body);
  await db.query(
    'UPDATE notifications SET read=true,updated_at=now() WHERE user_id=$1 AND ($2::int IS NULL OR id=$2)',
    [req.user.id, parsed.id || null],
  );
  res.json({ data: true });
});
app.get('/api/activity', async (req, res) => {
  const { rows } = await db.query(
    `SELECT a.*,e.name actor FROM activity_logs a JOIN users u ON u.id=a.actor_id JOIN employees e ON e.id=u.employee_id
    WHERE (a.project_id=ANY($1::int[]) OR ($2='ADMIN' AND a.project_id IS NULL))
    AND ($2<>'DEVELOPER' OR a.record_type<>'tasks' OR a.record_id IN (SELECT id FROM tasks WHERE assignee_id=$3))
    ORDER BY a.id DESC LIMIT 100`,
    [await allowedProjects(req.user), req.user.role, req.user.employee_id],
  );
  res.json({ data: rows });
});
app.use('/api', resources, analytics, ai);
app.use('/api', (_req, res) =>
  res.status(404).json({ error: 'Endpoint unavailable.' }),
);
const dist = fileURLToPath(new URL('../client/dist/', import.meta.url));
app.use(express.static(dist));
app.get(/.*/, (_req, res) => res.sendFile('index.html', { root: dist }));
app.use((error, _req, res, _next) => {
  if (error instanceof ZodError)
    return res
      .status(400)
      .json({
        error: 'Check the entered values.',
        details: error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
  if (['23505', '23503', '23514'].includes(error.code))
    return res
      .status(409)
      .json({
        error: 'The record conflicts with an existing value or relationship.',
      });
  if (error.status >= 400 && error.status < 600)
    return res.status(error.status).json({ error: error.message });
  console.error(
    'Request failed',
    error.code || error.name,
    error.message,
    error.stack?.split('\n')[1],
  );
  res.status(500).json({ error: 'The request could not be completed.' });
});
await migrate();
await seed();
await bootstrap();
app.listen(port, '0.0.0.0', () =>
  console.log('PixelForge Nexus listening on ' + port),
);
