import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Boxes,
  Bug,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Columns3,
  Download,
  FileText,
  FolderKanban,
  Gauge,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Settings,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  Badge,
  Brand,
  DataState,
  Notice,
  PageTitle,
  Panel,
} from './components.jsx';
import { initials, prettyDate, roles, send, shortDate, useApi } from './api.js';
import { Board, Records } from './records.jsx';
import { AIWorkspace } from './ai.jsx';

const commonEnd = [
  ['notifications', 'Notifications', Bell],
  ['settings', 'Settings', Settings],
];
const menu = {
  ADMIN: [
    ['', 'Dashboard', LayoutDashboard],
    ['employees', 'Employees', Users],
    ['departments', 'Departments', GitBranch],
    ['projects', 'Projects', Boxes],
    ['assignments', 'Resource Allocation', Gauge],
    ['sprints', 'Sprint Overview', CalendarDays],
    ['bugs', 'Bug Tracker', Bug],
    ['documents', 'Documentation', BookOpen],
    ['ai', 'AI Intelligence', Sparkles],
    ['reports', 'Reports', ChartNoAxesCombined],
    ...commonEnd,
  ],
  PROJECT_LEAD: [
    ['', 'Dashboard', LayoutDashboard],
    ['projects', 'My Projects', Boxes],
    ['sprints', 'Sprint Planning', CalendarDays],
    ['kanban', 'Kanban Board', Columns3],
    ['employees', 'Team Members', Users],
    ['tasks', 'Task Management', ClipboardList],
    ['bugs', 'Bug Tracker', Bug],
    ['documents', 'Documentation', BookOpen],
    ['ai', 'AI Project Manager', Sparkles],
    ['reports', 'Reports', ChartNoAxesCombined],
    ...commonEnd,
  ],
  DEVELOPER: [
    ['', 'My Dashboard', LayoutDashboard],
    ['tasks', 'My Tasks', ClipboardList],
    ['projects', 'My Projects', Boxes],
    ['sprints', 'My Sprint', CalendarDays],
    ['daily-updates', 'Daily Updates', Activity],
    ['bugs', 'Bug Reports', Bug],
    ['documents', 'Documentation', BookOpen],
    ['ai', 'AI Developer Assistant', Sparkles],
    ['notifications', 'Notifications', Bell],
    ['profile', 'Profile', Users],
    ['settings', 'Settings', Settings],
  ],
};
const roleArt = {
  ADMIN: 'admin-command-center',
  PROJECT_LEAD: 'lead-planning-studio',
  DEVELOPER: 'developer-workstation',
};

export function Workspace({ user, onLogout, theme, setTheme, readonly }) {
  const location = useLocation();
  const [open, setOpen] = useState(false),
    [logoutError, setLogoutError] = useState('');
  const notifications = useApi('notifications');
  useEffect(() => {
    setOpen(false);
    notifications.refresh();
  }, [location.pathname, notifications.refresh]);
  const path = location.pathname.replace(/^\/workspace\/?/, '').split('/')[0];
  const title =
    menu[user.role].find((item) => item[0] === path)?.[1] ||
    { milestones: 'Milestones', tasks: 'Task Management' }[path] ||
    'Workspace';
  const dev = user.role === 'DEVELOPER',
    admin = user.role === 'ADMIN';
  const wrapped = (type, label) => (
    <Records
      key={type}
      type={type}
      user={user}
      readonly={readonly}
      label={label}
    />
  );
  return (
    <div className="workspace">
      <aside className={'sidebar ' + (open ? 'sidebar-open' : '')}>
        <Brand />
        <div className="org">
          <span className="org-icon">N</span>
          <div>
            <strong>Nexora Digital Systems</strong>
            <small>Bengaluru · Engineering</small>
          </div>
        </div>
        <nav aria-label="Workspace navigation">
          {menu[user.role].map(([route, label, Icon]) => (
            <NavLink
              end={!route}
              key={route}
              to={'/workspace' + (route ? '/' + route : '')}
            >
              <Icon size={17} />
              <span>{label}</span>
              {route === 'notifications' &&
                Boolean(notifications.data?.filter((n) => !n.read).length) && (
                  <b>{notifications.data.filter((n) => !n.read).length}</b>
                )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{initials(user.name)}</div>
          <div>
            <strong>{user.name}</strong>
            <small>{roles[user.role]}</small>
          </div>
          <button
            className="icon"
            aria-label="Sign out"
            onClick={async () => {
              try {
                await onLogout();
              } catch (error) {
                setLogoutError(error.message);
              }
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      {open && (
        <button
          className="mobile-backdrop"
          aria-label="Close workspace navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="workspace-body">
        <header className="workspace-header">
          <button
            className="icon mobile-menu"
            aria-label={open ? 'Close workspace menu' : 'Open workspace menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <div>
            Workspace <span>/</span> <strong>{title}</strong>
          </div>
          <Link
            className="icon"
            to="/workspace/notifications"
            aria-label="Notifications"
          >
            <Bell size={19} />
            {notifications.data?.some((n) => !n.read) && <i />}
          </Link>
          <div className="avatar small">{initials(user.name)}</div>
        </header>
        <main className="workspace-main">
          <Notice>{logoutError}</Notice>
          {readonly && (
            <Notice kind="info">Public demonstration · read-only</Notice>
          )}
          <Routes>
            <Route index element={<Dashboard user={user} />} />
            <Route
              path="projects"
              element={wrapped('projects', admin ? 'Projects' : 'My Projects')}
            />
            <Route
              path="tasks"
              element={wrapped('tasks', dev ? 'My Tasks' : 'Task Management')}
            />
            <Route
              path="sprints"
              element={wrapped(
                'sprints',
                dev
                  ? 'My Sprint'
                  : admin
                    ? 'Sprint Overview'
                    : 'Sprint Planning',
              )}
            />
            <Route
              path="bugs"
              element={wrapped('bugs', dev ? 'Bug Reports' : 'Bug Tracker')}
            />
            <Route path="documents" element={wrapped('documents')} />
            {!dev && (
              <>
                <Route
                  path="employees"
                  element={wrapped(
                    'employees',
                    admin ? 'Employees' : 'Team Members',
                  )}
                />
                <Route
                  path="assignments"
                  element={<Allocation user={user} readonly={readonly} />}
                />
                <Route path="milestones" element={wrapped('milestones')} />
                <Route
                  path="kanban"
                  element={<Board user={user} readonly={readonly} />}
                />
                <Route path="reports" element={<Reports />} />
              </>
            )}
            {admin && (
              <Route path="departments" element={wrapped('departments')} />
            )}
            {dev && (
              <>
                <Route
                  path="daily-updates"
                  element={wrapped('daily-updates')}
                />
                <Route path="profile" element={<Profile user={user} />} />
              </>
            )}
            <Route
              path="ai"
              element={<AIWorkspace user={user} readonly={readonly} />}
            />
            <Route
              path="notifications"
              element={<Notifications resource={notifications} />}
            />
            <Route
              path="settings"
              element={
                <SettingsPage theme={theme} setTheme={setTheme} user={user} />
              }
            />
            <Route
              path="*"
              element={
                <>
                  <PageTitle title="Workspace page unavailable" />
                  <Link className="button outline" to="/workspace">
                    Back to dashboard <ArrowRight size={17} />
                  </Link>
                </>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}
function Stat({ label, value, icon: Icon, tone = 'purple', to }) {
  const body = (
    <>
      <span className={'stat-icon ' + tone}>
        <Icon size={18} />
      </span>
      <strong>{value}</strong>
      <span>{label}</span>
      {to && <ArrowUpRight className="stat-arrow" size={16} />}
    </>
  );
  return to ? (
    <Link className="stat" to={'/workspace/' + to}>
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}
const palette = { purple: '#a581ff', cyan: '#22c5d9', green: '#49cf91' };
const Chart = lazy(() => import('./chart.jsx'));
function Graph(props) {
  return (
    <Suspense
      fallback={
        <div className="chart empty" role="status">
          Loading chart…
        </div>
      }
    >
      <Chart {...props} />
    </Suspense>
  );
}
function ProjectTable({ rows }) {
  return rows.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Project</th>
            <th>Health</th>
            <th>Progress</th>
            <th>Deadline</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>
                <Link
                  className="row-link"
                  to={'/workspace/projects?id=' + p.id}
                >
                  {p.name}
                </Link>
              </td>
              <td>
                <Badge value={p.risk} />
              </td>
              <td>
                <div className="progress-cell">
                  <progress value={p.progress} max="100" />
                  {p.progress}%
                </div>
              </td>
              <td>{prettyDate(p.due_date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty">No projects available.</div>
  );
}
function Dashboard({ user }) {
  const data = useApi('analytics'),
    dev = user.role === 'DEVELOPER',
    admin = user.role === 'ADMIN';
  return (
    <>
      <PageTitle
        art={roleArt[user.role]}
        title={'Welcome back, ' + user.name.split(' ')[0] + '.'}
        subtitle={
          dev
            ? 'Your assigned work and delivery priorities at Nexora Digital Systems.'
            : 'Engineering delivery and project health at Nexora Digital Systems.'
        }
      />
      <DataState resource={data}>
        {(report) => {
          const m = report.metrics;
          const stats = dev
            ? [
                [
                  'Assigned tasks',
                  m.assigned,
                  ClipboardList,
                  'purple',
                  'tasks',
                ],
                ['Completed tasks', m.done, CheckCircle2, 'green', 'tasks'],
                ['Pending tasks', m.pending, Clock3, 'amber', 'tasks'],
                ['Active sprints', m.sprints, CalendarDays, 'blue', 'sprints'],
              ]
            : [
                ...(admin
                  ? [
                      [
                        'Total employees',
                        m.employees,
                        Users,
                        'purple',
                        'employees',
                      ],
                    ]
                  : []),
                ['Active projects', m.active, Boxes, 'blue', 'projects'],
                ['Pending tasks', m.pending, ClipboardList, 'amber', 'tasks'],
                ['Projects at risk', m.risk, Activity, 'red', 'reports'],
              ];
          const extra = dev
            ? [
                ['Overdue tasks', m.overdue, Clock3],
                [
                  'Reported bugs',
                  report.bugs.filter((b) => b.reporter_id === user.id).length,
                  Bug,
                ],
                ['Personal workload', m.utilization + '%', Gauge],
              ]
            : [
                ['Completed projects', m.completed, CheckCircle2],
                ['Overdue tasks', m.overdue, Clock3],
                ['Active sprints', m.sprints, CalendarDays],
                ['Critical bugs', m.critical, Bug],
                ['Utilization', m.utilization + '%', Gauge],
                ['Project completion', m.completion + '%', FolderKanban],
              ];
          return (
            <>
              <div className={'stats ' + (stats.length === 3 ? 'three' : '')}>
                {stats.map(([label, value, icon, tone, to]) => (
                  <Stat key={label} {...{ label, value, icon, tone, to }} />
                ))}
              </div>
              <div className="dashboard-grid">
                <Panel title={dev ? 'Daily work hours' : 'Project progress'}>
                  {dev ? (
                    <Graph
                      data={[...report.work].reverse()}
                      x="day"
                      y="hours"
                      date
                      kind="area"
                      integer={false}
                    />
                  ) : (
                    <Graph
                      data={report.projects.map((p) => ({
                        ...p,
                        short: p.name.split(' ')[0],
                      }))}
                      x="short"
                      y="progress"
                    />
                  )}
                </Panel>
                <Panel
                  title={dev ? 'Personal task completions' : 'Team workload'}
                >
                  {dev ? (
                    <Graph
                      data={report.trend}
                      x="day"
                      y="completed"
                      date
                      kind="area"
                      color={palette.cyan}
                    />
                  ) : (
                    <Graph
                      data={report.workload
                        .slice(0, 7)
                        .map((e) => ({ ...e, short: e.name.split(' ')[0] }))}
                      x="short"
                      y="hours"
                      color={palette.cyan}
                    />
                  )}
                </Panel>
              </div>
              <div className="secondary-stats">
                {extra.map(([label, value, icon]) => (
                  <Stat key={label} {...{ label, value, icon }} />
                ))}
              </div>
              <div className="dashboard-grid weighted">
                <Panel title="Project health" link="/workspace/projects">
                  <ProjectTable rows={report.projects} />
                </Panel>
                <Panel title="Upcoming deadlines">
                  {report.tasks
                    .filter(
                      (t) =>
                        t.status !== 'Done' &&
                        new Date(t.due_date) >=
                          new Date(new Date().toISOString().slice(0, 10)),
                    )
                    .slice(0, 6)
                    .map((t) => (
                      <Link
                        className="activity-row"
                        key={t.id}
                        to={'/workspace/tasks?id=' + t.id}
                      >
                        <Clock3 size={17} />
                        <div>
                          <strong>{t.title}</strong>
                          <small>
                            {t.project} · {shortDate(t.due_date)}
                          </small>
                        </div>
                      </Link>
                    ))}
                  {!report.tasks.some(
                    (t) =>
                      t.status !== 'Done' &&
                      new Date(t.due_date) >=
                        new Date(new Date().toISOString().slice(0, 10)),
                  ) && <div className="empty">No upcoming task deadlines.</div>}
                </Panel>
              </div>
              <div className="dashboard-grid">
                <Panel title="Recent activity">
                  {report.activity.length ? (
                    report.activity.slice(0, 6).map((a) => (
                      <div className="activity-row" key={a.id}>
                        <span className="avatar small">
                          {initials(a.actor)}
                        </span>
                        <div>
                          <strong>{a.actor}</strong> {a.action}{' '}
                          {a.project || a.record_type}
                          <small>{prettyDate(a.created_at)}</small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty">No recent activity.</div>
                  )}
                </Panel>
                <Panel
                  title={admin ? 'Department distribution' : 'Sprint progress'}
                >
                  {admin ? (
                    <Graph
                      data={report.departments.map((d) => ({
                        ...d,
                        short:
                          d.department === 'Product and Project Management'
                            ? 'Product'
                            : d.department === 'Quality Assurance'
                              ? 'QA'
                              : d.department === 'Cloud and DevOps'
                                ? 'Cloud'
                                : d.department,
                      }))}
                      x="short"
                      y="employees"
                      color={palette.green}
                    />
                  ) : (
                    <Graph
                      data={report.sprints
                        .filter((s) => s.status === 'Active')
                        .map((s) => ({ ...s, short: s.project.split(' ')[0] }))}
                      x="short"
                      y="completed_points"
                      color={palette.green}
                    />
                  )}
                </Panel>
              </div>
              {!dev && (
                <div className="dashboard-grid">
                  <Panel title="Task completion trend">
                    <Graph
                      data={report.trend}
                      x="day"
                      y="completed"
                      date
                      kind="area"
                    />
                  </Panel>
                  <Panel title="Management insights" link="/workspace/ai">
                    <div className="insight">
                      <Sparkles size={23} />
                      {report.insights.length ? (
                        report.insights.map((item, index) => (
                          <div className="comment" key={index}>
                            <strong>{item.project} · AI-generated</strong>
                            <p>{item.summary}</p>
                          </div>
                        ))
                      ) : (
                        <p>
                          Save a Risk Analyst or Report Generator response to
                          review it here.
                        </p>
                      )}
                      <Link className="button outline" to="/workspace/ai">
                        Open AI Intelligence <ArrowRight size={15} />
                      </Link>
                    </div>
                  </Panel>
                </div>
              )}
            </>
          );
        }}
      </DataState>
    </>
  );
}
const reports = {
  projects: [
    'Project completion',
    'name status progress due_date',
    'name',
    'progress',
  ],
  workload: [
    'Employee workload',
    'name department hours capacity',
    'name',
    'hours',
  ],
  sprints: [
    'Sprint performance',
    'project name status points completed_points',
    'name',
    'completed_points',
  ],
  bugs: [
    'Bug resolution',
    'project title severity status created_at resolved_at resolution_days',
    'status',
    'count',
  ],
  departments: [
    'Department utilization',
    'department employees hours capacity',
    'department',
    'hours',
  ],
  risks: [
    'Project risk',
    'name risk risk_tasks risk_bugs due_date',
    'name',
    'risk_tasks',
  ],
  tasks: [
    'Task completion',
    'project title priority status due_date completed_at',
    'status',
    'count',
  ],
};
function exportCsv(rows, columns) {
  const safe = (value) => {
    const text = String(value ?? '');
    return (
      '"' +
      (/^[=+\-@\t\r\n]/.test(text) ? "'" : '') +
      text.replaceAll('"', '""') +
      '"'
    );
  };
  const url = URL.createObjectURL(
    new Blob(
      [
        [columns, ...rows.map((row) => columns.map((key) => row[key]))]
          .map((values) => values.map(safe).join(','))
          .join('\r\n'),
      ],
      { type: 'text/csv;charset=utf-8' },
    ),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pixelforge-report.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Reports() {
  const projects = useApi('projects?limit=200');
  const [project, setProject] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [type, setType] = useState('projects'),
    [sprint, setSprint] = useState('');
  const query = new URLSearchParams({
    ...(project ? { project } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  });
  const result = useApi('reports?' + query);
  const [label, keys, x, y] = reports[type],
    columns = keys.split(' ');
  return (
    <>
      <PageTitle
        title="Reports & Analytics"
        subtitle="Review project performance and export database-driven reports."
        art="analytics-center"
      />
      <div className="panel filters report-filters">
        <label>
          Report
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(reports).map(([key, [name]]) => (
              <option value={key} key={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Project
          <select
            value={project}
            onChange={(e) => {
              setProject(e.target.value);
              setSprint('');
            }}
          >
            <option value="">All projects</option>
            {projects.data?.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </div>
      <DataState resource={result}>
        {(data) => {
          const rows = type === 'risks' ? data.projects : data[type];
          const counts = Object.entries(
            rows.reduce(
              (values, row) => ({
                ...values,
                [row.status]: (values[row.status] || 0) + 1,
              }),
              {},
            ),
          ).map(([status, count]) => ({ status, count }));
          const sprintId =
            sprint ||
            String(
              data.sprints.find((s) => s.status === 'Active')?.id ||
                data.sprints[0]?.id ||
                '',
            );
          return (
            <>
              <div className="report-actions">
                <button
                  className="button outline"
                  onClick={() => exportCsv(rows, columns)}
                >
                  <Download size={16} /> Export CSV
                </button>
                <button
                  className="button outline"
                  onClick={() => window.print()}
                >
                  <Printer size={16} /> Print / PDF
                </button>
              </div>
              <Panel title={type === 'sprints' ? 'Sprint velocity' : label}>
                <Graph
                  data={
                    y === 'count'
                      ? counts
                      : rows
                          .filter(
                            (row) =>
                              type !== 'sprints' || row.status === 'Complete',
                          )
                          .slice(0, 14)
                  }
                  x={x}
                  y={y}
                />
              </Panel>
              {type === 'sprints' && (
                <Panel title="Sprint burndown">
                  <div className="filters">
                    <select
                      aria-label="Select sprint"
                      value={sprintId}
                      onChange={(e) => setSprint(e.target.value)}
                    >
                      {data.sprints.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.project} · {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Graph
                    data={data.burndown.filter(
                      (row) => String(row.id) === sprintId,
                    )}
                    x="day"
                    y="remaining"
                    kind="area"
                    date
                  />
                </Panel>
              )}
              <Panel title={label}>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        {columns.map((key) => (
                          <th key={key}>{key.replaceAll('_', ' ')}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, index) => (
                        <tr key={row.id || index}>
                          {columns.map((key) => (
                            <td key={key}>
                              {[
                                'status',
                                'risk',
                                'severity',
                                'priority',
                              ].includes(key) ? (
                                <Badge value={row[key]} />
                              ) : key.endsWith('_at') ||
                                key.endsWith('_date') ? (
                                prettyDate(row[key])
                              ) : (
                                row[key]
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!rows.length && (
                  <div className="empty">No matching records.</div>
                )}
              </Panel>
            </>
          );
        }}
      </DataState>
    </>
  );
}
function Allocation({ user, readonly }) {
  const result = useApi('analytics'),
    [q, setQ] = useState('');
  return (
    <>
      <Records type="assignments" user={user} readonly={readonly} />
      <Panel title="Engineering capacity">
        <div className="filters">
          <label>
            Find a team member
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or department"
            />
          </label>
        </div>
        <DataState resource={result}>
          {(data) => (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Estimated work</th>
                    <th>Availability</th>
                    <th>Load</th>
                  </tr>
                </thead>
                <tbody>
                  {data.workload
                    .filter((e) =>
                      [e.name, e.department]
                        .join(' ')
                        .toLowerCase()
                        .includes(q.toLowerCase()),
                    )
                    .map((e) => (
                      <tr key={e.id}>
                        <td>
                          <Link
                            className="row-link"
                            to={'/workspace/employees?id=' + e.id}
                          >
                            {e.name}
                          </Link>
                        </td>
                        <td>{e.department}</td>
                        <td>{e.hours}h</td>
                        <td>{e.capacity}h</td>
                        <td>
                          <Badge
                            value={
                              e.hours > e.capacity ? 'At risk' : 'Available'
                            }
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </DataState>
      </Panel>
    </>
  );
}
function Notifications({ resource }) {
  const [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function mark(id) {
    setBusy(true);
    setError('');
    try {
      await send('notifications', 'PATCH', id ? { id } : {});
      resource.refresh();
      setMessage(
        id
          ? 'Notification marked as read.'
          : 'All notifications marked as read.',
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Notifications"
        subtitle="Assignments, reviews and project updates."
      >
        <button
          disabled={busy || !resource.data?.some((n) => !n.read)}
          className="button outline"
          onClick={() => mark()}
        >
          Mark all as read
        </button>
      </PageTitle>
      <Notice>{error}</Notice>
      <Notice kind="success">{message}</Notice>
      <Panel title="Inbox">
        <DataState resource={resource} empty="You’re all caught up.">
          {(rows) =>
            rows.map((n) => (
              <div className="activity-row notification" key={n.id}>
                <Bell size={16} />
                <Link to={n.href}>
                  <strong>{n.message}</strong>
                  <small>{prettyDate(n.created_at)}</small>
                </Link>
                {!n.read && (
                  <button
                    className="inline"
                    disabled={busy}
                    onClick={() => mark(n.id)}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            ))
          }
        </DataState>
      </Panel>
    </>
  );
}
function Profile({ user }) {
  const person = useApi('employees/' + user.employee_id);
  return (
    <>
      <PageTitle
        title="My Profile"
        subtitle="Your Nexora Digital Systems employee record."
        art="developer-workstation"
      />
      <Panel title={user.name}>
        <p>
          {user.designation} · {roles[user.role]}
        </p>
        <p>{user.email}</p>
        <DataState resource={person}>
          {(row) => (
            <p>
              {row.code} · {row.experience} years of experience ·{' '}
              {row.skills.join(', ')}
            </p>
          )}
        </DataState>
      </Panel>
    </>
  );
}
function SettingsPage({ theme, setTheme, user }) {
  const [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function change(value) {
    setBusy(true);
    setError('');
    try {
      await send('settings', 'PATCH', { theme: value });
      setTheme(value);
      setMessage('Appearance saved.');
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Settings"
        subtitle="Manage your workspace appearance."
      />
      <Notice>{error}</Notice>
      <Notice kind="success">{message}</Notice>
      <Panel title="Appearance">
        <label>
          Color theme
          <select
            disabled={busy}
            value={theme}
            onChange={(e) => change(e.target.value)}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>
      </Panel>
      <Panel title="Account">
        <p>
          {user.name} · {user.email}
        </p>
      </Panel>
    </>
  );
}
