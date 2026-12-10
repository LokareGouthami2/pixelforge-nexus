import { Router } from 'express';
import { z } from 'zod';
import { db } from '../database/db.js';
import { allowedProjects, fail } from '../security.js';
import { id } from '../resources.js';

const router = Router();
const reportFilters = z.object({
  project: id.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export async function workloadData(user, projectIds) {
  return (
    await db.query(
      `SELECT e.id,e.name,e.capacity,d.name AS department,
    COALESCE(SUM(t.estimated_hours) FILTER (WHERE t.status NOT IN ('Done','Backlog')),0)::int AS hours
    FROM employees e JOIN departments d ON d.id=e.department_id LEFT JOIN tasks t ON t.assignee_id=e.id AND t.project_id=ANY($1::int[])
    WHERE e.active AND ($2='ADMIN' OR ($2='DEVELOPER' AND e.id=$3) OR
      ($2='PROJECT_LEAD' AND e.id IN (SELECT employee_id FROM project_assignments WHERE project_id=ANY($1::int[]))))
    GROUP BY e.id,d.name ORDER BY hours DESC,e.name`,
      [projectIds, user.role, user.employee_id],
    )
  ).rows;
}

router.get(['/analytics', '/reports'], async (req, res) => {
  const { project, from, to } = reportFilters.parse(req.query);
  if (from && to && from > to)
    throw fail(400, 'Choose an end date on or after the start date.');
  let projects = await allowedProjects(req.user);
  if (project) {
    if (!projects.includes(project)) throw fail(404, 'Project unavailable.');
    projects = [project];
  }
  const actor = req.user.role === 'DEVELOPER' ? req.user.employee_id : null;
  const [
    projectData,
    taskData,
    bugData,
    sprintData,
    workload,
    activity,
    trend,
    work,
    burndown,
    headcount,
    insights,
  ] = await Promise.all([
    db.query(
      `WITH weights AS (SELECT project_id,round(100.0*sum(weight) FILTER(WHERE complete)/NULLIF(sum(weight),0))::int progress FROM milestones GROUP BY project_id)
      SELECT p.id,p.name,p.status,p.priority,p.due_date,e.name lead,COALESCE(w.progress,0) progress,
      (SELECT count(*)::int FROM tasks t WHERE t.project_id=p.id AND ($2::int IS NULL OR t.assignee_id=$2) AND t.status<>'Done' AND (t.due_date<current_date OR t.blocked)) risk_tasks,
      (SELECT count(*)::int FROM bugs b WHERE b.project_id=p.id AND b.severity='Critical' AND b.status NOT IN ('Fixed','Closed')) risk_bugs
      FROM projects p JOIN employees e ON e.id=p.lead_id LEFT JOIN weights w ON w.project_id=p.id
      WHERE p.id=ANY($1::int[]) AND p.status<>'Archived' ORDER BY p.due_date`,
      [projects, actor],
    ),
    db.query(
      `SELECT t.id,t.title,t.status,t.due_date,t.blocked,t.completed_at,p.name project,t.priority,t.estimated_hours,t.actual_hours
      FROM tasks t JOIN projects p ON p.id=t.project_id WHERE t.project_id=ANY($1::int[]) AND ($2::int IS NULL OR t.assignee_id=$2)
      AND ($3::date IS NULL OR t.due_date >= $3) AND ($4::date IS NULL OR t.due_date <= $4) ORDER BY t.due_date`,
      [projects, actor, from || null, to || null],
    ),
    db.query(
      `SELECT b.id,b.title,b.status,b.severity,b.reporter_id,b.created_at,b.resolved_at,round((extract(epoch FROM b.resolved_at-b.created_at)/86400)::numeric,1)::float AS resolution_days,p.name project FROM bugs b JOIN projects p ON p.id=b.project_id
      WHERE b.project_id=ANY($1::int[]) AND ($2::date IS NULL OR b.created_at::date >= $2) AND ($3::date IS NULL OR b.created_at::date <= $3) ORDER BY b.id`,
      [projects, from || null, to || null],
    ),
    db.query(
      `SELECT s.id,s.name,p.name project,s.start_date,s.end_date,s.status,COALESCE(sum(t.story_points),0)::int points,
      COALESCE(sum(t.story_points) FILTER(WHERE t.status='Done'),0)::int completed_points
      FROM sprints s JOIN projects p ON p.id=s.project_id LEFT JOIN tasks t ON t.sprint_id=s.id AND ($2::int IS NULL OR t.assignee_id=$2)
      WHERE s.project_id=ANY($1::int[]) AND ($3::date IS NULL OR s.end_date>= $3) AND ($4::date IS NULL OR s.start_date<= $4) GROUP BY s.id,p.name ORDER BY s.start_date,s.id`,
      [projects, actor, from || null, to || null],
    ),
    workloadData(req.user, projects),
    db.query(
      `SELECT a.*,e.name actor,p.name project FROM activity_logs a JOIN users u ON u.id=a.actor_id JOIN employees e ON e.id=u.employee_id
      LEFT JOIN projects p ON p.id=a.project_id WHERE (a.project_id=ANY($1::int[]) OR ($2 AND a.project_id IS NULL))
      AND ($3 OR a.record_type<>'tasks' OR a.record_id IN (SELECT id FROM tasks WHERE assignee_id=$4)) ORDER BY a.id DESC LIMIT 10`,
      [projects, req.user.role === 'ADMIN', !actor, actor],
    ),
    db.query(
      `SELECT dates.d::date AS day,count(t.id)::int AS completed FROM generate_series(current_date-13,current_date,'1 day') AS dates(d)
      LEFT JOIN tasks t ON t.completed_at::date=dates.d::date AND t.project_id=ANY($1::int[]) AND ($2::int IS NULL OR t.assignee_id=$2)
      WHERE ($3::date IS NULL OR dates.d::date >= $3) AND ($4::date IS NULL OR dates.d::date <= $4)
      GROUP BY dates.d ORDER BY dates.d`,
      [projects, actor, from || null, to || null],
    ),
    db.query(
      `SELECT l.day,sum(l.hours)::float AS hours FROM work_logs l JOIN tasks t ON t.id=l.task_id WHERE l.user_id=$1
      AND t.project_id=ANY($2::int[]) GROUP BY l.day ORDER BY l.day DESC LIMIT 14`,
      [req.user.id, projects],
    ),
    db.query(
      `SELECT s.id,dates.d::date AS day,coalesce(sum(t.story_points) FILTER(WHERE t.completed_at IS NULL OR t.completed_at::date>dates.d::date),0)::int remaining
      FROM sprints s CROSS JOIN LATERAL generate_series(GREATEST(s.start_date,s.end_date-120),LEAST(s.end_date,current_date),'1 day') AS dates(d)
      LEFT JOIN tasks t ON t.sprint_id=s.id AND ($2::int IS NULL OR t.assignee_id=$2)
      WHERE s.project_id=ANY($1::int[]) AND s.status IN ('Active','Complete')
      AND ($3::date IS NULL OR s.end_date >= $3) AND ($4::date IS NULL OR s.start_date <= $4) GROUP BY s.id,dates.d ORDER BY dates.d`,
      [projects, actor, from || null, to || null],
    ),
    req.user.role === 'ADMIN'
      ? db.query('SELECT count(*)::int AS total FROM employees')
      : { rows: [] },
    db.query(
      `SELECT c.agent,p.name AS project,left(m.content->>'summary',750) AS summary
      FROM ai_generated_reports r JOIN ai_messages m ON m.id=r.message_id JOIN ai_conversations c ON c.id=m.conversation_id
      JOIN projects p ON p.id=r.project_id WHERE r.user_id=$1 AND r.project_id=ANY($2::int[]) AND c.agent IN ('risk','report')
      ORDER BY r.id DESC LIMIT 3`,
      [req.user.id, projects],
    ),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const projectRows = projectData.rows.map((p) => ({
    ...p,
    risk:
      p.status === 'Complete'
        ? 'Healthy'
        : p.risk_bugs || p.risk_tasks >= 3
          ? 'At risk'
          : p.risk_tasks
            ? 'Watch'
            : 'Healthy',
  }));
  const tasks = taskData.rows,
    bugs = bugData.rows,
    sprints = sprintData.rows;
  const pending = tasks.filter((t) => t.status !== 'Done');
  const active = projectRows.filter((p) => p.status !== 'Complete');
  const departments = Object.values(
    workload.reduce((all, row) => {
      const entry = (all[row.department] ??= {
        department: row.department,
        employees: 0,
        hours: 0,
        capacity: 0,
      });
      entry.employees++;
      entry.hours += row.hours;
      entry.capacity += row.capacity;
      return all;
    }, {}),
  );
  const capacity = workload.reduce((sum, row) => sum + row.capacity, 0);
  const utilization = capacity
    ? Math.round(
        (workload.reduce((sum, row) => sum + row.hours, 0) / capacity) * 100,
      )
    : 0;
  const metrics = {
    employees: headcount.rows[0]?.total ?? workload.length,
    active: active.length,
    completed: projectRows.length - active.length,
    pending: pending.length,
    overdue: pending.filter(
      (t) => new Date(t.due_date).toISOString().slice(0, 10) < today,
    ).length,
    assigned: tasks.length,
    done: tasks.length - pending.length,
    sprints: sprints.filter((s) => s.status === 'Active').length,
    critical: bugs.filter(
      (b) =>
        b.severity === 'Critical' && !['Closed', 'Fixed'].includes(b.status),
    ).length,
    risk: active.filter((p) => p.risk === 'At risk').length,
    utilization,
    completion: projectRows.length
      ? Math.round(
          ((projectRows.length - active.length) / projectRows.length) * 100,
        )
      : 0,
  };
  res.json({
    data: {
      metrics,
      projects: projectRows,
      tasks,
      bugs,
      sprints,
      workload,
      activity: activity.rows,
      trend: trend.rows,
      work: work.rows,
      burndown: burndown.rows,
      insights: insights.rows,
      departments,
    },
  });
});
export default router;
