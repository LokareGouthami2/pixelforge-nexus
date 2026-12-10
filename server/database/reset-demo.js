import { db, transaction } from './db.js';
import { seed } from './seed.js';

try {
  if (
    process.env.DEMO_MODE !== 'true' ||
    process.argv[2] !== '--confirm-fresh-demo'
  )
    throw new Error(
      'Set DEMO_MODE=true and pass --confirm-fresh-demo for a dedicated demonstration database.',
    );
  await transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(995133)');
    const {
      rows: [account],
    } = await client.query(
      'SELECT count(*)::int AS count FROM users WHERE email=ANY($1::text[])',
      [
        [
          'admin@nexora.example',
          'lead@nexora.example',
          'developer@nexora.example',
        ],
      ],
    );
    if (account.count !== 3)
      throw new Error(
        'The database does not contain the expected demo accounts.',
      );
    await client.query(`TRUNCATE user_sessions, ai_imports, activity_logs, ai_generated_reports, ai_messages, ai_conversations,
      bug_comments, bugs, daily_updates, document_versions, documents, work_logs, task_status_history, task_comments,
      task_dependencies, tasks, sprints, milestones, project_assignments, projects, notifications, user_settings,
      users, employees, departments RESTART IDENTITY`);
    await seed(client);
  });
  console.log('Demo records restored.');
} finally {
  await db.end();
}
