import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db } from './database/db.js';

export const fail = (status, message) =>
  Object.assign(new Error(message), { status });
const roles = ['ADMIN', 'PROJECT_LEAD', 'DEVELOPER'];
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32)
  throw new Error('JWT_SECRET must contain at least 32 characters');
const cookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};
const lookup = `SELECT u.id,u.email,u.role,u.employee_id,u.session_version,u.password_hash,
 e.name,e.designation,e.active FROM users u JOIN employees e ON e.id=u.employee_id`;
const publicUser = ({ password_hash, session_version, active, ...user }) =>
  user;
const dummy = bcrypt.hashSync(crypto.randomUUID(), 12);
export async function login(req, res) {
  const { email, password } = z
    .object({ email: z.email().max(254), password: z.string().min(1).max(72) })
    .parse(req.body);
  const {
    rows: [user],
  } = await db.query(lookup + ' WHERE u.email=$1', [email.toLowerCase()]);
  const correct = await bcrypt.compare(password, user?.password_hash || dummy);
  if (!correct || !user?.active)
    throw fail(401, 'Email or password is incorrect.');
  const session = crypto.randomUUID();
  await db.query('DELETE FROM user_sessions WHERE expires_at <= now()');
  await db.query(
    "INSERT INTO user_sessions(id,user_id,expires_at) VALUES($1,$2,now()+interval '8 hours')",
    [session, user.id],
  );
  const token = jwt.sign({ version: user.session_version }, jwtSecret, {
    subject: String(user.id),
    jwtid: session,
    expiresIn: '8h',
    algorithm: 'HS256',
    issuer: 'pixelforge-nexus',
  });
  res
    .cookie('nexus_session', token, { ...cookie, maxAge: 8 * 3600 * 1000 })
    .json({ data: publicUser(user) });
}
export async function authenticate(req, _res, next) {
  let payload;
  try {
    const token = req.headers.cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('nexus_session='))
      ?.slice(14);
    payload = jwt.verify(token, jwtSecret, {
      algorithms: ['HS256'],
      issuer: 'pixelforge-nexus',
    });
  } catch {
    throw fail(401, 'Please sign in.');
  }
  const {
    rows: [user],
  } = await db.query(
    lookup +
      ' JOIN user_sessions s ON s.user_id=u.id WHERE u.id=$1 AND s.id=$2 AND s.expires_at>now()',
    [payload.sub, payload.jti],
  );
  if (
    !user?.active ||
    user.session_version !== payload.version ||
    !roles.includes(user.role)
  )
    throw fail(401, 'Please sign in.');
  req.user = publicUser(user);
  req.sessionId = payload.jti;
  next();
}
export async function logout(req, res) {
  await db.query('DELETE FROM user_sessions WHERE id=$1 AND user_id=$2', [
    req.sessionId,
    req.user.id,
  ]);
  res.clearCookie('nexus_session', cookie).json({ data: true });
}
export function requireRole(user, ...allowed) {
  if (!allowed.includes(user.role))
    throw fail(403, 'Your role cannot perform this action.');
}
export async function allowedProjects(user, client = db) {
  if (user.role === 'ADMIN')
    return (await client.query('SELECT id FROM projects')).rows.map(
      (row) => row.id,
    );
  if (user.role === 'PROJECT_LEAD')
    return (
      await client.query(
        "SELECT id FROM projects WHERE lead_id=$1 AND status<>'Archived'",
        [user.employee_id],
      )
    ).rows.map((row) => row.id);
  return (
    await client.query(
      "SELECT p.id FROM projects p JOIN project_assignments a ON p.id=a.project_id WHERE a.employee_id=$1 AND p.status<>'Archived'",
      [user.employee_id],
    )
  ).rows.map((row) => row.id);
}
