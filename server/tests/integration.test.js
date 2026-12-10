import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

const enabled = Boolean(process.env.TEST_DATABASE_URL);
const password = 'NexusDemo@2026';
const stamp = Date.now();
const today = new Date().toISOString().slice(0, 10);
let child,
  base,
  admin,
  lead,
  developer,
  project,
  task,
  sprint,
  bug,
  doc,
  employee;
async function call(path, { method = 'GET', data, cookie } = {}) {
  const response = await fetch(base + '/api/' + path, {
    method,
    headers: {
      ...(data ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return {
    status: response.status,
    body: await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';')[0],
  };
}
async function expect(path, options, status = 200) {
  const result = await call(path, options);
  assert.equal(result.status, status, JSON.stringify(result.body));
  return result.body.data;
}
const login = (email) =>
  call('auth/login', {
    method: 'POST',
    data: { email: email + '@nexora.example', password },
  });
async function start(fixture = false) {
  const probe = createServer();
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  base = 'http://127.0.0.1:' + port;
  const env = {
    ...process.env,
    PORT: String(port),
    NODE_ENV: 'development',
    DEMO_MODE: 'true',
    DEMO_READ_ONLY: 'false',
    JWT_SECRET: crypto.randomUUID() + '-test',
    DATABASE_URL: process.env.TEST_DATABASE_URL,
    GEMINI_API_KEY: '',
    GEMINI_MODEL: '',
  };
  if (fixture) {
    env.GEMINI_API_KEY = 'local-fixture';
    env.GEMINI_MODEL = 'gemini-flash-fixture';
  }
  child = spawn(
    process.execPath,
    [
      ...(fixture ? ['--import', './server/tests/gemini-fixture.js'] : []),
      'server/index.js',
    ],
    { env, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Server startup exceeded 30 seconds')),
      30000,
    );
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error('Server exited with ' + code));
    });
    child.stdout.on('data', (data) => {
      if (String(data).includes('listening on')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', (data) => process.stderr.write(data));
  });
}
before(async () => {
  if (enabled) await start();
});
after(() => child?.kill());
test(
  'role-scoped PostgreSQL workflows',
  {
    skip: enabled
      ? false
      : 'Set TEST_DATABASE_URL to a disposable PostgreSQL database.',
  },
  async (t) => {
    await t.test(
      'health, authentication, demo accounts, cookies, and session isolation',
      async () => {
        assert.equal((await expect('health')).database, 'ok');
        await expect('projects', {}, 401);
        await expect(
          'auth/login',
          {
            method: 'POST',
            data: { email: 'admin@nexora.example', password: 'wrong-password' },
          },
          401,
        );
        for (const [account, role] of [
          ['admin', 'ADMIN'],
          ['lead', 'PROJECT_LEAD'],
          ['developer', 'DEVELOPER'],
        ]) {
          const result = await login(account);
          assert.equal(result.status, 200);
          assert.equal(result.body.data.role, role);
          assert.match(result.cookie, /^nexus_session=/);
          if (account === 'admin') admin = result.cookie;
          if (account === 'lead') lead = result.cookie;
          if (account === 'developer') developer = result.cookie;
        }
        const second = await login('admin');
        await expect('auth/logout', {
          method: 'POST',
          cookie: second.cookie,
          data: {},
        });
        await expect('auth/me', { cookie: second.cookie }, 401);
        assert.equal(
          (await expect('auth/me', { cookie: admin })).role,
          'ADMIN',
        );
      },
    );
    await t.test(
      'seed minimums and cross-project and privilege rejection',
      async () => {
        const all = await expect('projects?limit=200', { cookie: admin });
        assert.ok(all.length >= 6);
        assert.ok(
          (await expect('employees?limit=200', { cookie: admin })).length >= 30,
        );
        assert.ok(
          (await expect('tasks?limit=200', { cookie: admin })).length >= 96,
        );
        assert.ok(
          (await expect('sprints?limit=200', { cookie: admin })).length >= 18,
        );
        assert.ok(
          (await expect('bugs?limit=200', { cookie: admin })).length >= 24,
        );
        assert.ok(
          (await expect('documents?limit=200', { cookie: admin })).length >= 18,
        );
        const leadProjects = await expect('projects', { cookie: lead });
        assert.deepEqual(
          leadProjects
            .filter((p) => p.name === 'MediSync Cloud')
            .map((p) => p.progress),
          [78],
        );
        const hidden = all.find((p) => p.name === 'FinEdge Analytics');
        await expect('projects/' + hidden.id, { cookie: lead }, 404);
        await expect('projects/' + hidden.id, { cookie: developer }, 404);
        const foreign = (
          await expect('tasks?project=' + hidden.id, { cookie: admin })
        )[0];
        await expect(
          'tasks/' + foreign.id,
          { cookie: lead, method: 'PATCH', data: { status: 'Done' } },
          404,
        );
        await expect(
          'projects',
          { cookie: developer, method: 'POST', data: {} },
          403,
        );
        await expect('departments', { cookie: developer }, 403);
        await expect(
          'auth/me',
          { cookie: admin, method: 'PATCH', data: { role: 'DEVELOPER' } },
          404,
        );
      },
    );
    await t.test(
      'employee management, project creation, assignment, milestones and sprint editing',
      async () => {
        const [department] = await expect('departments', { cookie: admin });
        const [leader] = await expect('employees?q=Rahul', { cookie: admin });
        employee = await expect(
          'employees',
          {
            cookie: admin,
            method: 'POST',
            data: {
              code: 'TEST' + stamp,
              name: 'Integration Engineer',
              email: 'test' + stamp + '@nexora.example',
              designation: 'Engineer',
              department_id: department.id,
              skills: ['React'],
              experience: 3,
              joined: today,
              capacity: 40,
              active: true,
              role: 'DEVELOPER',
              password: 'TestingAccount-Only-123',
            },
          },
          201,
        );
        const edited = await expect('employees/' + employee.id, {
          cookie: admin,
          method: 'PATCH',
          data: { capacity: 24 },
        });
        assert.equal(edited.capacity, 24);
        project = await expect(
          'projects',
          {
            cookie: admin,
            method: 'POST',
            data: {
              name: 'Integration Project ' + stamp,
              client: 'Demo Client',
              type: 'Internal',
              description: 'Integration fixture',
              stack: ['React'],
              lead_id: leader.id,
              start_date: today,
              due_date: today,
              priority: 'Medium',
              status: 'Planning',
            },
          },
          201,
        );
        await expect('projects/' + project.id, {
          cookie: admin,
          method: 'PATCH',
          data: { status: 'In Progress' },
        });
        const [assigned] = await expect('employees?q=Aditya', {
          cookie: admin,
        });
        await expect(
          'assignments',
          {
            cookie: admin,
            method: 'POST',
            data: { project_id: project.id, employee_id: assigned.id },
          },
          201,
        );
        await expect(
          'milestones',
          {
            cookie: lead,
            method: 'POST',
            data: {
              project_id: project.id,
              title: 'Release verified',
              due_date: today,
              weight: 100,
              complete: true,
            },
          },
          201,
        );
        sprint = await expect(
          'sprints',
          {
            cookie: lead,
            method: 'POST',
            data: {
              project_id: project.id,
              name: 'Integration Sprint',
              goal: 'Exercise sprint updates',
              start_date: today,
              end_date: today,
              status: 'Active',
              retrospective: '',
            },
          },
          201,
        );
        await expect('sprints/' + sprint.id, {
          cookie: lead,
          method: 'PATCH',
          data: { retrospective: 'Tested sprint persistence.' },
        });
      },
    );
    await t.test(
      'task status persistence, developer work logs and lead approval',
      async () => {
        const [assigned] = await expect('employees?q=Aditya', {
          cookie: admin,
        });
        task = await expect(
          'tasks',
          {
            cookie: lead,
            method: 'POST',
            data: {
              project_id: project.id,
              sprint_id: sprint.id,
              title: 'Test task ' + stamp,
              description: 'Integration steps',
              assignee_id: assigned.id,
              priority: 'Medium',
              status: 'To Do',
              estimated_hours: 6,
              actual_hours: 0,
              story_points: 3,
              start_date: today,
              due_date: today,
              labels: ['quality'],
              blocked: false,
            },
          },
          201,
        );
        await expect(
          'tasks/' + task.id,
          {
            cookie: developer,
            method: 'PATCH',
            data: { assignee_id: employee.id },
          },
          400,
        );
        await expect(
          'tasks/' + task.id,
          { cookie: developer, method: 'PATCH', data: { status: 'Done' } },
          403,
        );
        await expect('tasks/' + task.id, {
          cookie: developer,
          method: 'PATCH',
          data: { status: 'Code Review' },
        });
        await expect(
          'work-logs',
          {
            cookie: developer,
            method: 'POST',
            data: {
              task_id: task.id,
              day: today,
              hours: 2.5,
              note: 'Verified tests',
            },
          },
          201,
        );
        await expect(
          'tasks/' + task.id + '/comments',
          {
            cookie: developer,
            method: 'POST',
            data: { body: 'Ready for review.' },
          },
          201,
        );
        const updated = await expect('tasks/' + task.id, { cookie: lead });
        assert.equal(updated.status, 'Code Review');
        assert.equal(Number(updated.actual_hours), 2.5);
        await expect('tasks/' + task.id, {
          cookie: lead,
          method: 'PATCH',
          data: { status: 'Done' },
        });
        assert.equal(
          (await expect('tasks/' + task.id, { cookie: lead })).status,
          'Done',
        );
      },
    );
    await t.test(
      'bug workflow, Markdown versions, notifications, reports and AI offline',
      async () => {
        bug = await expect(
          'bugs',
          {
            cookie: developer,
            method: 'POST',
            data: {
              project_id: project.id,
              title: 'Refresh loses filter',
              description: 'Reproduced after refresh',
              steps: 'Select and refresh',
              expected: 'Preserve filter',
              actual: 'Filter clears',
              severity: 'Major',
              priority: 'High',
              status: 'Open',
              assignee_id: null,
              resolution: '',
            },
          },
          201,
        );
        const [assigned] = await expect('employees?q=Aditya', {
          cookie: admin,
        });
        await expect('bugs/' + bug.id, {
          cookie: lead,
          method: 'PATCH',
          data: { status: 'Assigned', assignee_id: assigned.id },
        });
        await expect('bugs/' + bug.id, {
          cookie: developer,
          method: 'PATCH',
          data: { status: 'Fixed', resolution: 'Restore the saved filter.' },
        });
        doc = await expect(
          'documents',
          {
            cookie: lead,
            method: 'POST',
            data: {
              project_id: project.id,
              title: 'Release notes',
              category: 'Meeting Notes',
              body: '# Initial notes',
            },
          },
          201,
        );
        await expect('documents/' + doc.id, {
          cookie: lead,
          method: 'PATCH',
          data: { body: '# Revised notes' },
        });
        assert.equal(
          (
            await expect('documents/' + doc.id + '/versions', {
              cookie: developer,
            })
          ).length,
          2,
        );
        const notifications = await expect('notifications', {
          cookie: developer,
        });
        assert.ok(
          notifications.some((n) => n.href === '/workspace/bugs?id=' + bug.id),
        );
        await expect('notifications', {
          cookie: developer,
          method: 'PATCH',
          data: {},
        });
        assert.ok(
          (await expect('notifications', { cookie: developer })).every(
            (n) => n.read,
          ),
        );
        const report = await expect('reports?project=' + project.id, {
          cookie: admin,
        });
        assert.equal(report.projects[0].progress, 100);
        assert.equal(report.metrics.done, 1);
        assert.equal(report.sprints[0].completed_points, 3);
        assert.equal(
          (await expect('ai/status', { cookie: lead })).available,
          false,
        );
        await expect(
          'ai/generate',
          {
            cookie: lead,
            method: 'POST',
            data: {
              agent: 'risk',
              project_id: project.id,
              prompt: 'Assess the delivery risks.',
            },
          },
          503,
        );
        await expect(
          'ai/generate',
          {
            cookie: developer,
            method: 'POST',
            data: {
              agent: 'resource',
              project_id: project.id,
              prompt: 'Suggest project staffing.',
            },
          },
          403,
        );
      },
    );
  },
);

test(
  'Gemini service contract with a simulated upstream',
  { skip: !enabled },
  async () => {
    await new Promise((resolve) => {
      child.once('exit', resolve);
      child.kill();
    });
    await start(true);
    const account = await login('lead');
    const cookie = account.cookie;
    const [target] = await expect('projects', { cookie });
    const requestFor = (
      agent,
      prompt = 'Review project details and prepare a draft.',
    ) => ({
      cookie,
      method: 'POST',
      data: { agent, project_id: target.id, prompt },
    });
    assert.equal((await expect('ai/status', { cookie })).available, true);
    for (const agent of [
      'manager',
      'planner',
      'resource',
      'risk',
      'docs',
      'report',
      'developer',
    ]) {
      const result = await expect('ai/generate', requestFor(agent));
      assert.equal(result.answer.summary, 'Test fixture response');
      const messages = await expect(
        'ai/conversations/' + result.conversation_id,
        { cookie },
      );
      assert.equal(messages.length, 2);
      if (agent === 'planner') {
        await expect('ai/messages/' + result.message_id + '/save', {
          cookie,
          method: 'POST',
          data: {},
        });
        assert.equal(
          (
            await expect('ai/messages/' + result.message_id + '/import', {
              cookie,
              method: 'POST',
              data: { kind: 'tasks' },
            })
          ).count,
          1,
        );
        await expect(
          'ai/messages/' + result.message_id + '/import',
          { cookie, method: 'POST', data: { kind: 'tasks' } },
          409,
        );
      }
      // The endpoint permits six requests per account per minute.
      if (agent === 'report') break;
    }
    await expect('ai/generate', requestFor('developer'), 429);
    const devCookie = (await login('developer')).cookie;
    const devOptions = (prompt) => ({
      ...requestFor('developer', prompt),
      cookie: devCookie,
    });
    assert.equal(
      (
        await expect(
          'ai/generate',
          devOptions('Explain what this project does.'),
        )
      ).answer.summary,
      'Test fixture response',
    );
    await expect('ai/generate', devOptions('simulate quota'), 429);
    await expect('ai/generate', devOptions('simulate invalid'), 502);
  },
);
