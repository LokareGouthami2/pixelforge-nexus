import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { insert, transaction } from './db.js';

export async function bootstrap() {
  if (process.env.DEMO_MODE === 'true') return;
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL,
    password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email && !password) return;
  const account = z
    .object({ email: z.email().max(254), password: z.string().min(16).max(72) })
    .parse({ email, password });
  await transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(995134)');
    if ((await client.query('SELECT 1 FROM users LIMIT 1')).rowCount) return;
    const {
      rows: [department],
    } = await client.query(
      "INSERT INTO departments(name) VALUES('Administration') ON CONFLICT(name) DO UPDATE SET name=excluded.name RETURNING id",
    );
    const employee = await insert(client, 'employees', {
      code: 'ADMIN001',
      name: 'Workspace Administrator',
      email: account.email.toLowerCase(),
      designation: 'Administrator',
      department_id: department.id,
      experience: 0,
      joined: new Date().toISOString().slice(0, 10),
    });
    await insert(client, 'users', {
      employee_id: employee.id,
      email: employee.email,
      password_hash: await bcrypt.hash(account.password, 12),
      role: 'ADMIN',
    });
  });
}
