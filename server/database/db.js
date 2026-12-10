import 'dotenv/config';
import pg from 'pg';
import { readFile, readdir } from 'node:fs/promises';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 8,
});
db.on('error', (error) => console.error('PostgreSQL pool error', error.code));
export async function transaction(run) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
// Table and column names are exclusively selected by server-side definitions.
export async function insert(client, table, values) {
  const keys = Object.keys(values);
  const { rows } = await client.query(
    `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING *`,
    Object.values(values),
  );
  return rows[0];
}
export async function update(client, table, id, values) {
  const keys = Object.keys(values);
  const { rows } = await client.query(
    `UPDATE ${table} SET ${keys
      .map((k, i) => k + '=$' + (i + 1))
      .concat('updated_at=now()')
      .join(',')} WHERE id=$${keys.length + 1} RETURNING *`,
    [...Object.values(values), id],
  );
  return rows[0];
}
export async function migrate() {
  const directory = new URL('./migrations/', import.meta.url);
  await transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(995132)');
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY,applied_at timestamptz DEFAULT now())',
    );
    for (const name of (await readdir(directory))
      .filter((name) => name.endsWith('.sql'))
      .sort()) {
      if (
        (
          await client.query('SELECT 1 FROM schema_migrations WHERE name=$1', [
            name,
          ])
        ).rowCount
      )
        continue;
      await client.query(await readFile(new URL(name, directory), 'utf8'));
      await client.query('INSERT INTO schema_migrations(name) VALUES($1)', [
        name,
      ]);
    }
  });
}
