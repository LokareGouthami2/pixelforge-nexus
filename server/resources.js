import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db, insert, transaction, update } from './database/db.js';
import { allowedProjects, fail, requireRole } from './security.js';

export const id = z.coerce.number().int().positive().max(2147483647);
const positive = z.number().int().positive();
const nullableId = positive.nullable();
const str = z.string().trim().min(1).max(250);
const body = z.string().max(30000);
const date = z.iso.date();
const hours = z.number().min(0).max(10000);
const priority = z.enum(['Low', 'Medium', 'High', 'Critical']);
export const taskStatus = z.enum([
  'Backlog',
  'To Do',
  'In Progress',
  'Code Review',
  'Testing',
  'Done',
]);
const project_id = positive;
const catalog = {
  employees: {
    fields: {
      code: str,
      name: str,
      email: z.email().max(254),
      designation: str,
      department_id: positive,
      skills: z.array(str).max(30),
      experience: z.number().int().min(0).max(60),
      joined: date,
      capacity: z.number().int().min(0).max(80),
      active: z.boolean(),
    },
    label: 'name',
    restricted: true,
  },
  departments: { fields: { name: str }, label: 'name', restricted: true },
  projects: {
    fields: {
      name: str,
      client: str,
      type: str,
      description: body,
      stack: z.array(str).max(30),
      lead_id: positive,
      start_date: date,
      due_date: date,
      priority,
      status: z.enum([
        'Planning',
        'In Progress',
        'Testing',
        'Review',
        'Complete',
        'Archived',
      ]),
    },
    label: 'name',
  },
  assignments: {
    table: 'project_assignments',
    fields: { project_id, employee_id: positive },
    project: true,
  },
  milestones: {
    fields: {
      project_id,
      title: str,
      due_date: date,
      weight: z.number().int().min(1).max(100),
      complete: z.boolean(),
    },
    label: 'title',
    project: true,
  },
  sprints: {
    fields: {
      project_id,
      name: str,
      goal: body,
      start_date: date,
      end_date: date,
      status: z.enum(['Planned', 'Active', 'Complete']),
      retrospective: body,
    },
    label: 'name',
    project: true,
  },
  tasks: {
    fields: {
      project_id,
      sprint_id: nullableId,
      title: str,
      description: body,
      assignee_id: nullableId,
      priority,
      status: taskStatus,
      estimated_hours: hours,
      actual_hours: hours,
      story_points: z.number().int().min(0).max(100),
      start_date: date,
      due_date: date,
      labels: z.array(str).max(20),
      blocked: z.boolean(),
    },
    label: 'title',
    project: true,
  },
  bugs: {
    fields: {
      project_id,
      title: str,
      description: body,
      steps: body,
      expected: body,
      actual: body,
      severity: z.enum(['Minor', 'Moderate', 'Major', 'Critical']),
      priority,
      assignee_id: nullableId,
      status: z.enum([
        'Open',
        'Assigned',
        'In Progress',
        'Fixed',
        'Retesting',
        'Closed',
        'Reopened',
      ]),
      resolution: body,
    },
    label: 'title',
    project: true,
  },
  documents: {
    fields: {
      project_id,
      title: str,
      category: z.enum([
        'Software Requirements Specification',
        'API Documentation',
        'Database Design',
        'System Architecture',
        'User Guide',
        'Deployment Guide',
        'Testing Report',
        'Meeting Notes',
        'Sprint Retrospective',
      ]),
      body,
    },
    label: 'title',
    project: true,
  },
  'daily-updates': {
    table: 'daily_updates',
    fields: {
      project_id,
      day: date,
      completed: body,
      next_steps: body,
      blockers: body,
    },
    project: true,
  },
};
const listQuery = z.object({
  q: z.string().max(150).optional(),
  project: id.optional(),
  department: id.optional(),
  role: z.enum(['ADMIN', 'PROJECT_LEAD', 'DEVELOPER']).optional(),
  category: str.optional(),
  page: id.default(1),
  limit: id.refine((n) => n <= 200).default(50),
});
const send = (res, data, status = 200) => res.status(status).json({ data });
function scope(key, user, projects, alias = 'r') {
  const rule = catalog[key];
  const filters = [];
  const values = [];
  const add = (sql, value) => {
    values.push(value);
    filters.push(sql.replace('?', '$' + values.length));
  };
  if (key === 'projects') add(`${alias}.id=ANY(?::int[])`, projects);
  if (rule.project) add(`${alias}.project_id=ANY(?::int[])`, projects);
  if (key === 'tasks' && user.role === 'DEVELOPER')
    add(`${alias}.assignee_id=?`, user.employee_id);
  if (key === 'daily-updates' && user.role === 'DEVELOPER')
    add(`${alias}.user_id=?`, user.id);
  if (key === 'employees' && user.role !== 'ADMIN') {
    add(
      `${alias}.id IN (SELECT employee_id FROM project_assignments WHERE project_id=ANY(?::int[]))`,
      projects,
    );
    if (user.role === 'DEVELOPER')
      filters[filters.length - 1] =
        `(${filters.at(-1)} OR ${alias}.id=${Number(user.employee_id)})`;
  }
  return { filters, values, add };
}
export async function readRecord(
  client,
  key,
  recordId,
  user,
  projects,
  lock = false,
) {
  const { filters, values, add } = scope(key, user, projects);
  add('r.id=?', recordId);
  const {
    rows: [row],
  } = await client.query(
    `SELECT r.* FROM ${catalog[key].table || key} r WHERE ${filters.join(' AND ')}${lock ? ' FOR UPDATE' : ''}`,
    values,
  );
  if (!row) throw fail(404, 'Record unavailable.');
  return row;
}
export async function audit(
  client,
  user,
  project,
  action,
  record_type,
  record_id,
) {
  await insert(client, 'activity_logs', {
    actor_id: user.id,
    project_id: project,
    action,
    record_type,
    record_id,
  });
}
async function notify(client, employee, message, href) {
  if (employee)
    await client.query(
      'INSERT INTO notifications(user_id,message,href) SELECT id,$2,$3 FROM users WHERE employee_id=$1',
      [employee, message, href],
    );
}
async function notifyProject(client, project, message, href) {
  await client.query(
    `INSERT INTO notifications(user_id,message,href)
    SELECT u.id,$2,$3 FROM users u WHERE u.employee_id IN
    (SELECT employee_id FROM project_assignments WHERE project_id=$1 UNION SELECT lead_id FROM projects WHERE id=$1)`,
    [project, message, href],
  );
}
async function validateRelation(client, project, employee) {
  if (
    employee &&
    !(
      await client.query(
        `SELECT 1 FROM employees e WHERE e.active AND e.id=$2 AND
  (EXISTS(SELECT 1 FROM project_assignments WHERE project_id=$1 AND employee_id=$2)
  OR EXISTS(SELECT 1 FROM projects WHERE id=$1 AND lead_id=$2))`,
        [project, employee],
      )
    ).rowCount
  )
    throw fail(400, 'Assignee must be an active member of this project.');
}
function permission(key, user) {
  if (['employees', 'departments', 'projects'].includes(key))
    requireRole(user, 'ADMIN');
  else if (
    ['assignments', 'milestones', 'sprints', 'documents', 'tasks'].includes(key)
  )
    requireRole(user, 'ADMIN', 'PROJECT_LEAD');
}
const router = Router();

for (const [key, rule] of Object.entries(catalog)) {
  const table = rule.table || key;
  router.get('/' + key, async (req, res) => {
    const user = req.user,
      query = listQuery.parse(req.query);
    if (key === 'departments') requireRole(user, 'ADMIN');
    const projects = await allowedProjects(user);
    const { filters, values, add } = scope(key, user, projects);
    if (query.q && rule.label)
      add(`r.${rule.label} ILIKE ?`, '%' + query.q + '%');
    if (query.project && rule.project) add('r.project_id=?', query.project);
    if (query.department && key === 'employees')
      add('r.department_id=?', query.department);
    if (query.role && key === 'employees') add('u.role=?', query.role);
    if (query.category && key === 'documents')
      add('r.category=?', query.category);
    const selection =
      {
        employees: `r.*,u.role,d.name AS department,COALESCE((SELECT sum(estimated_hours) FROM tasks t WHERE t.assignee_id=r.id AND t.status NOT IN ('Done','Backlog') AND (u2.role='ADMIN' OR t.project_id=ANY(p_scope.ids))),0)::int AS workload,ARRAY(SELECT p.name FROM projects p JOIN project_assignments a ON a.project_id=p.id WHERE a.employee_id=r.id AND p.id=ANY(p_scope.ids) ORDER BY p.name) AS projects`,
        projects: `r.*,e.name AS lead,COALESCE((SELECT round(100.0*sum(weight) FILTER(WHERE complete)/NULLIF(sum(weight),0)) FROM milestones m WHERE m.project_id=r.id),0)::int AS progress`,
        tasks: `r.*,e.name AS assignee,p.name AS project`,
        bugs: `r.*,e.name AS assignee,p.name AS project`,
        sprints: `r.*,p.name AS project,COALESCE(sum(t.story_points),0)::int AS points,COALESCE(sum(t.story_points) FILTER(WHERE t.status='Done'),0)::int AS completed_points`,
        documents: `r.*,p.name AS project,e.name AS author`,
        assignments: `r.*,e.name AS employee,p.name AS project`,
      }[key] || 'r.*';
    const joins =
      {
        employees: `LEFT JOIN users u ON u.employee_id=r.id LEFT JOIN departments d ON d.id=r.department_id JOIN users u2 ON u2.id=${Number(user.id)} CROSS JOIN (SELECT ARRAY[${projects.map(Number).join(',')}]::int[] ids) p_scope`,
        projects: 'JOIN employees e ON e.id=r.lead_id',
        tasks:
          'LEFT JOIN employees e ON e.id=r.assignee_id JOIN projects p ON p.id=r.project_id',
        bugs: 'LEFT JOIN employees e ON e.id=r.assignee_id JOIN projects p ON p.id=r.project_id',
        sprints: `JOIN projects p ON p.id=r.project_id LEFT JOIN tasks t ON t.sprint_id=r.id ${user.role === 'DEVELOPER' ? 'AND t.assignee_id=' + Number(user.employee_id) : ''}`,
        documents:
          'JOIN projects p ON p.id=r.project_id JOIN users u ON u.id=r.author_id JOIN employees e ON e.id=u.employee_id',
        assignments:
          'JOIN projects p ON p.id=r.project_id JOIN employees e ON e.id=r.employee_id',
      }[key] || '';
    const order =
      key === 'tasks' || key === 'bugs'
        ? 'r.updated_at DESC,r.id DESC'
        : 'r.id';
    const { rows } = await db.query(
      `SELECT ${selection},count(*) OVER()::int AS total_count FROM ${table} r ${joins} ${filters.length ? 'WHERE ' + filters.join(' AND ') : ''}
      ${key === 'sprints' ? 'GROUP BY r.id,p.name' : ''} ORDER BY ${order} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, query.limit, (query.page - 1) * query.limit],
    );
    res.json({
      data: rows.map(({ total_count, ...row }) => row),
      meta: {
        page: query.page,
        limit: query.limit,
        total: rows[0]?.total_count || 0,
      },
    });
  });
  router.get('/' + key + '/:id', async (req, res) => {
    if (key === 'departments') requireRole(req.user, 'ADMIN');
    send(
      res,
      await readRecord(
        db,
        key,
        id.parse(req.params.id),
        req.user,
        await allowedProjects(req.user),
      ),
    );
  });
  for (const method of ['post', 'patch'])
    router[method](
      '/' + key + (method === 'patch' ? '/:id' : ''),
      async (req, res) => {
        const user = req.user,
          editing = method === 'patch';
        let fields = rule.fields;
        if (key === 'tasks' && editing && user.role === 'DEVELOPER')
          fields = { status: taskStatus };
        else if (key === 'bugs' && user.role === 'DEVELOPER')
          fields = editing
            ? { status: fields.status, resolution: body }
            : { ...fields, assignee_id: z.null().optional() };
        else permission(key, user);
        if (key === 'assignments' && editing)
          throw fail(
            405,
            'Replace an assignment by removing it and assigning the new employee.',
          );
        if (key === 'daily-updates' && editing)
          fields = { completed: body, next_steps: body, blockers: body };
        if (key === 'employees') {
          if (
            editing &&
            process.env.DEMO_MODE === 'true' &&
            [1, 3, 9].includes(Number(req.params.id)) &&
            (req.body.active === false || req.body.email)
          )
            throw fail(403, 'Public demo account access is protected.');
          if (!editing)
            fields = {
              ...fields,
              role: z.enum(['ADMIN', 'PROJECT_LEAD', 'DEVELOPER']),
              password: z.string().min(12).max(72),
            };
        }
        if (editing && rule.project) {
          const { project_id: _, ...rest } = fields;
          fields = rest;
        }
        const schema = z.strictObject(fields);
        const input = (editing ? schema.partial() : schema).parse(req.body);
        if (!Object.keys(input).length)
          throw fail(400, 'Provide at least one field.');
        const result = await transaction(async (client) => {
          const projects = await allowedProjects(user, client);
          const previous = editing
            ? await readRecord(
                client,
                key,
                id.parse(req.params.id),
                user,
                projects,
                true,
              )
            : null;
          const project =
            previous?.project_id ??
            input.project_id ??
            (key === 'projects' ? previous?.id : null);
          if (rule.project && !projects.includes(project))
            throw fail(404, 'Project unavailable.');
          if (
            key === 'daily-updates' &&
            editing &&
            previous.user_id !== user.id
          )
            throw fail(403, 'Only the author can edit a daily update.');
          if (['projects', 'sprints', 'tasks'].includes(key)) {
            const combined = { ...previous, ...input };
            if (
              combined.start_date &&
              new Date(combined.start_date) >
                new Date(combined.due_date || combined.end_date)
            )
              throw fail(400, 'End date must be on or after the start date.');
          }
          if (
            key === 'projects' &&
            input.lead_id &&
            !(
              await client.query(
                "SELECT 1 FROM users u JOIN employees e ON e.id=u.employee_id WHERE e.id=$1 AND e.active AND u.role='PROJECT_LEAD'",
                [input.lead_id],
              )
            ).rowCount
          )
            throw fail(400, 'Select an active project lead.');
          if (key === 'tasks' || key === 'bugs')
            await validateRelation(client, project, input.assignee_id);
          if (
            key === 'assignments' &&
            !(
              await client.query(
                'SELECT 1 FROM employees WHERE id=$1 AND active',
                [input.employee_id],
              )
            ).rowCount
          )
            throw fail(400, 'Choose an active employee.');
          if (key === 'bugs' && user.role === 'DEVELOPER') {
            if (editing && previous.assignee_id !== user.employee_id)
              throw fail(
                403,
                'Only the assigned developer can update this bug.',
              );
            if (
              (!editing && input.status !== 'Open') ||
              (editing &&
                input.status &&
                !['In Progress', 'Fixed', 'Reopened'].includes(input.status))
            )
              throw fail(403, 'That bug status requires a project lead.');
          }
          if (
            key === 'tasks' &&
            user.role === 'DEVELOPER' &&
            (input.status === 'Done' || previous.status === 'Done')
          )
            throw fail(
              403,
              'Completed work requires a project lead’s approval.',
            );
          if (
            key === 'tasks' &&
            input.status &&
            input.status !== previous?.status
          )
            input.completed_at = input.status === 'Done' ? new Date() : null;
          if (
            key === 'bugs' &&
            input.status &&
            input.status !== previous?.status
          ) {
            input.resolved_at = ['Fixed', 'Retesting', 'Closed'].includes(
              input.status,
            )
              ? previous?.resolved_at || new Date()
              : null;
          }
          if (!editing && key === 'tasks') input.created_by = user.id;
          if (!editing && key === 'bugs') input.reporter_id = user.id;
          if (!editing && key === 'documents') input.author_id = user.id;
          if (!editing && key === 'daily-updates') input.user_id = user.id;
          const { password, role, ...data } = input;
          if (key === 'employees' && data.email)
            data.email = data.email.toLowerCase();
          const row = editing
            ? await update(client, table, previous.id, data)
            : await insert(client, table, data);
          if (key === 'employees' && !editing) {
            await insert(client, 'users', {
              employee_id: row.id,
              email: row.email,
              role,
              password_hash: await bcrypt.hash(password, 12),
            });
          } else if (
            key === 'employees' &&
            (input.email || input.active !== undefined)
          ) {
            await client.query(
              'UPDATE users SET email=$1,session_version=session_version+1,updated_at=now() WHERE employee_id=$2',
              [row.email, row.id],
            );
          }
          if (key === 'projects' && input.lead_id)
            await client.query(
              'INSERT INTO project_assignments(project_id,employee_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
              [row.id, row.lead_id],
            );
          if (key === 'tasks' && previous && previous.status !== row.status)
            await insert(client, 'task_status_history', {
              task_id: row.id,
              actor_id: user.id,
              previous: previous.status,
              status: row.status,
            });
          if (key === 'documents')
            await insert(client, 'document_versions', {
              document_id: row.id,
              author_id: user.id,
              title: row.title,
              category: row.category,
              body: row.body,
            });
          await audit(
            client,
            user,
            key === 'projects' ? row.id : project,
            editing ? 'updated' : 'created',
            key,
            row.id,
          );
          const href = '/workspace/' + key + '?id=' + row.id;
          if (
            ['tasks', 'bugs'].includes(key) &&
            row.assignee_id !== previous?.assignee_id
          )
            await notify(
              client,
              row.assignee_id,
              'You were assigned: ' + row.title,
              href,
            );
          if (
            key === 'tasks' &&
            row.status === 'Code Review' &&
            previous?.status !== 'Code Review'
          ) {
            const {
              rows: [lead],
            } = await client.query('SELECT lead_id FROM projects WHERE id=$1', [
              project,
            ]);
            await notify(
              client,
              lead.lead_id,
              'Review requested: ' + row.title,
              href,
            );
          }
          if (
            ['documents', 'sprints'].includes(key) ||
            (key === 'projects' && row.status !== previous?.status)
          )
            await notifyProject(
              client,
              project || row.id,
              `${editing ? 'Updated' : 'New'}: ${row.title || row.name}`,
              href,
            );
          return row;
        });
        send(res, result, editing ? 200 : 201);
      },
    );
}

router.delete('/assignments/:id', async (req, res) => {
  requireRole(req.user, 'ADMIN', 'PROJECT_LEAD');
  await transaction(async (client) => {
    const row = await readRecord(
      client,
      'assignments',
      id.parse(req.params.id),
      req.user,
      await allowedProjects(req.user, client),
      true,
    );
    const { rowCount } = await client.query(
      `DELETE FROM project_assignments a USING projects p
     WHERE a.id=$1 AND p.id=a.project_id AND p.lead_id<>a.employee_id
     AND NOT EXISTS(SELECT 1 FROM tasks WHERE project_id=a.project_id AND assignee_id=a.employee_id AND status<>'Done')
     AND NOT EXISTS(SELECT 1 FROM bugs WHERE project_id=a.project_id AND assignee_id=a.employee_id AND status<>'Closed')`,
      [row.id],
    );
    if (!rowCount)
      throw fail(
        409,
        'Reassign open tasks and bugs before removing this employee. Project leads cannot be removed here.',
      );
    await audit(
      client,
      req.user,
      row.project_id,
      'removed',
      'assignments',
      row.id,
    );
  });
  send(res, true);
});
for (const [key, table, parent] of [
  ['tasks', 'task_comments', 'task_id'],
  ['bugs', 'bug_comments', 'bug_id'],
  ['documents', 'document_versions', 'document_id'],
]) {
  const child = key === 'documents' ? 'versions' : 'comments';
  router.get(`/${key}/:id/${child}`, async (req, res) => {
    const row = await readRecord(
      db,
      key,
      id.parse(req.params.id),
      req.user,
      await allowedProjects(req.user),
    );
    const { rows } = await db.query(
      `SELECT c.*,e.name AS author FROM ${table} c JOIN users u ON u.id=c.author_id JOIN employees e ON e.id=u.employee_id WHERE c.${parent}=$1 ORDER BY c.id DESC LIMIT 100`,
      [row.id],
    );
    send(res, rows);
  });
  if (key !== 'documents')
    router.post(`/${key}/:id/${child}`, async (req, res) => {
      const values = z
        .strictObject({ body: z.string().trim().min(1).max(5000) })
        .parse(req.body);
      send(
        res,
        await transaction(async (client) => {
          const row = await readRecord(
            client,
            key,
            id.parse(req.params.id),
            req.user,
            await allowedProjects(req.user, client),
          );
          const result = await insert(client, table, {
            ...values,
            [parent]: row.id,
            author_id: req.user.id,
          });
          await audit(
            client,
            req.user,
            row.project_id,
            'commented on',
            key,
            row.id,
          );
          return result;
        }),
        201,
      );
    });
}
router.get('/tasks/:id/dependencies', async (req, res) => {
  const row = await readRecord(
    db,
    'tasks',
    id.parse(req.params.id),
    req.user,
    await allowedProjects(req.user),
  );
  const { rows } = await db.query(
    `SELECT d.id,t.id AS task_id,t.title,t.status FROM task_dependencies d JOIN tasks t ON t.id=d.depends_on
    WHERE d.task_id=$1 AND ($2 OR t.assignee_id=$3)`,
    [row.id, req.user.role !== 'DEVELOPER', req.user.employee_id],
  );
  send(res, rows);
});
router.post('/tasks/:id/dependencies', async (req, res) => {
  requireRole(req.user, 'ADMIN', 'PROJECT_LEAD');
  const { depends_on } = z
    .strictObject({ depends_on: positive })
    .parse(req.body);
  send(
    res,
    await transaction(async (client) => {
      const projects = await allowedProjects(req.user, client);
      const row = await readRecord(
        client,
        'tasks',
        id.parse(req.params.id),
        req.user,
        projects,
      );
      await client.query('SELECT id FROM projects WHERE id=$1 FOR UPDATE', [
        row.project_id,
      ]);
      const { rowCount } = await client.query(
        `WITH RECURSIVE downstream(id) AS (SELECT $1::int UNION SELECT d.depends_on FROM task_dependencies d JOIN downstream ON d.task_id=downstream.id)
      SELECT 1 FROM downstream WHERE id=$2`,
        [depends_on, row.id],
      );
      if (rowCount) throw fail(409, 'This dependency would create a cycle.');
      const result = await insert(client, 'task_dependencies', {
        project_id: row.project_id,
        task_id: row.id,
        depends_on,
      });
      await audit(
        client,
        req.user,
        row.project_id,
        'added a dependency to',
        'tasks',
        row.id,
      );
      return result;
    }),
    201,
  );
});
router.post('/work-logs', async (req, res) => {
  const data = z
    .strictObject({
      task_id: positive,
      day: date,
      hours: z.number().gt(0).max(24),
      note: z.string().max(2000),
    })
    .parse(req.body);
  const result = await transaction(async (client) => {
    const row = await readRecord(
      client,
      'tasks',
      data.task_id,
      req.user,
      await allowedProjects(req.user, client),
      true,
    );
    const log = await insert(client, 'work_logs', {
      ...data,
      user_id: req.user.id,
    });
    await client.query(
      'UPDATE tasks SET actual_hours=actual_hours+$1,updated_at=now() WHERE id=$2',
      [data.hours, row.id],
    );
    await audit(
      client,
      req.user,
      row.project_id,
      'logged work on',
      'tasks',
      row.id,
    );
    return log;
  });
  send(res, result, 201);
});
router.get('/work-logs', async (req, res) => {
  const { rows } = await db.query(
    'SELECT w.*,t.title FROM work_logs w JOIN tasks t ON t.id=w.task_id WHERE w.user_id=$1 AND t.project_id=ANY($2::int[]) ORDER BY w.id DESC LIMIT 100',
    [req.user.id, await allowedProjects(req.user)],
  );
  send(res, rows);
});
export default router;
