import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from 'lucide-react';
import Markdown from 'react-markdown';
import { Badge, DataState, Modal, Notice, PageTitle } from './components.jsx';
import { initials, prettyDate, roles, send, useApi } from './api.js';

export const statuses = [
  'Backlog',
  'To Do',
  'In Progress',
  'Code Review',
  'Testing',
  'Done',
];
const priorities = ['Low', 'Medium', 'High', 'Critical'];
const bugStatuses = [
  'Open',
  'Assigned',
  'In Progress',
  'Fixed',
  'Retesting',
  'Closed',
  'Reopened',
];
const categories = [
  'Software Requirements Specification',
  'API Documentation',
  'Database Design',
  'System Architecture',
  'User Guide',
  'Deployment Guide',
  'Testing Report',
  'Meeting Notes',
  'Sprint Retrospective',
];
const today = () => new Date().toISOString().slice(0, 10);
const fields = {
  code: ['Employee ID'],
  name: ['Name'],
  email: ['Email address', 'email'],
  designation: ['Designation'],
  department_id: ['Department', 'departments'],
  skills: ['Skills (comma-separated)', 'list'],
  experience: ['Years of experience', 'number'],
  joined: ['Joining date', 'date'],
  capacity: ['Available hours', 'number'],
  active: ['Active account', 'bool'],
  role: ['Access role', Object.keys(roles)],
  password: ['Initial password', 'password'],
  client: ['Client'],
  type: ['Project type'],
  description: ['Description', 'textarea'],
  stack: ['Technology stack (comma-separated)', 'list'],
  lead_id: ['Project lead', 'leads'],
  start_date: ['Start date', 'date'],
  due_date: ['Due date', 'date'],
  end_date: ['End date', 'date'],
  priority: ['Priority', priorities],
  project_id: ['Project', 'projects'],
  sprint_id: ['Sprint', 'sprints'],
  assignee_id: ['Assignee', 'members'],
  estimated_hours: ['Estimated hours', 'number'],
  actual_hours: ['Actual hours', 'number'],
  story_points: ['Story points', 'number'],
  labels: ['Labels (comma-separated)', 'list'],
  blocked: ['Blocked', 'bool'],
  title: ['Title'],
  goal: ['Sprint goal', 'textarea'],
  retrospective: ['Retrospective notes', 'textarea'],
  weight: ['Milestone weight', 'number'],
  complete: ['Complete', 'bool'],
  employee_id: ['Employee', 'employees'],
  steps: ['Steps to reproduce', 'textarea'],
  expected: ['Expected behavior', 'textarea'],
  actual: ['Actual behavior', 'textarea'],
  severity: ['Severity', ['Minor', 'Moderate', 'Major', 'Critical']],
  resolution: ['Resolution notes', 'textarea'],
  category: ['Category', categories],
  body: ['Markdown content', 'textarea'],
  day: ['Work date', 'date'],
  completed: ['Completed work', 'textarea'],
  next_steps: ['Next steps', 'textarea'],
  blockers: ['Blockers', 'textarea'],
};
export const defs = {
  employees: {
    title: 'Employees',
    single: 'employee',
    sub: 'Manage people, availability and access.',
    art: 'engineering-team',
    edit: 'code name email designation department_id skills experience joined capacity active',
    create: 'role password',
    columns: 'name designation department role capacity active',
    admin: true,
  },
  departments: {
    title: 'Departments',
    single: 'department',
    sub: 'Organize the company’s engineering functions.',
    art: 'engineering-team',
    edit: 'name',
    columns: 'name',
    admin: true,
  },
  projects: {
    title: 'Projects',
    single: 'project',
    sub: 'Track milestones, teams and delivery across your portfolio.',
    art: 'project-universe',
    edit: 'name client type description stack lead_id start_date due_date priority status',
    states: [
      'Planning',
      'In Progress',
      'Testing',
      'Review',
      'Complete',
      'Archived',
    ],
    columns: 'name lead priority status progress due_date',
    admin: true,
  },
  assignments: {
    title: 'Resource Allocation',
    single: 'assignment',
    sub: 'Review capacity and manage project staffing.',
    art: 'engineering-team',
    edit: 'project_id employee_id',
    columns: 'employee project',
    noEdit: true,
  },
  milestones: {
    title: 'Milestones',
    single: 'milestone',
    sub: 'Set weighted delivery checkpoints and track progress.',
    art: 'project-universe',
    edit: 'project_id title due_date weight complete',
    columns: 'title due_date weight complete',
  },
  sprints: {
    title: 'Sprint Planning',
    single: 'sprint',
    sub: 'Plan iterations, review goals and track completed story points.',
    art: 'sprint-collaboration',
    edit: 'project_id name goal start_date end_date status retrospective',
    states: ['Planned', 'Active', 'Complete'],
    columns: 'name project status points completed_points end_date',
  },
  tasks: {
    title: 'Task Management',
    single: 'task',
    sub: 'Track work from backlog to approval.',
    art: 'sprint-collaboration',
    edit: 'project_id sprint_id title description assignee_id priority status estimated_hours actual_hours story_points start_date due_date labels blocked',
    states: statuses,
    columns: 'title project assignee priority status due_date',
  },
  bugs: {
    title: 'Bug Tracker',
    single: 'bug',
    sub: 'Triage, assign and resolve defects across your projects.',
    art: 'debugging-lab',
    edit: 'project_id title description steps expected actual severity priority assignee_id status resolution',
    states: bugStatuses,
    columns: 'title project severity assignee status',
  },
  documents: {
    title: 'Documentation',
    single: 'document',
    sub: 'Find technical knowledge, project references and version history.',
    art: 'documentation-library',
    edit: 'project_id title category body',
    columns: 'title project category author updated_at',
  },
  'daily-updates': {
    title: 'Daily Updates',
    single: 'update',
    sub: 'Share progress, next steps and blockers with your project team.',
    art: 'developer-workstation',
    edit: 'project_id day completed next_steps blockers',
    columns: 'day completed next_steps blockers',
  },
};
const titleFor = (key) =>
  fields[key]?.[0] ||
  {
    completed_points: 'Completed points',
    points: 'Story points',
    updated_at: 'Last updated',
    lead: 'Project lead',
  }[key] ||
  key.replaceAll('_', ' ');
function renderCell(key, value) {
  if (['status', 'role', 'severity', 'priority'].includes(key))
    return <Badge value={value} />;
  if (key.includes('date') || ['day', 'updated_at', 'joined'].includes(key))
    return prettyDate(value);
  if (key === 'progress')
    return (
      <div className="progress-cell">
        <progress max="100" value={value} />
        <span>{value}%</span>
      </div>
    );
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.join(', ') || '—';
  return value ?? '—';
}
function optionsFor(data, label = 'name') {
  return (data || []).map((item) => [item.id, item[label]]);
}
function Editor({ type, user, record, defaults, onClose, onSaved }) {
  const definition = defs[type],
    isEdit = Boolean(record),
    dev = user.role === 'DEVELOPER';
  const [values, setValues] = useState(() => {
    const result = { ...defaults, ...record };
    for (const name of definition.edit.split(' ')) {
      const descriptor = fields[name]?.[1];
      if (descriptor === 'date')
        result[name] = result[name]
          ? new Date(result[name]).toISOString().slice(0, 10)
          : today();
      if (descriptor === 'list') result[name] = (result[name] || []).join(', ');
      if (descriptor === 'number')
        result[name] =
          result[name] ??
          ({ capacity: 40, weight: 10, story_points: 1, estimated_hours: 4 }[
            name
          ] ||
            0);
      if (descriptor === 'bool')
        result[name] = result[name] ?? name === 'active';
    }
    result.status ??= definition.states?.[0];
    result.priority ??= 'Medium';
    result.severity ??= 'Moderate';
    result.category ??= categories[0];
    result.role ??= 'DEVELOPER';
    return result;
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const keys = (
    dev && isEdit && type === 'tasks'
      ? 'status'
      : dev && isEdit && type === 'bugs'
        ? 'status resolution'
        : definition.edit +
          (!isEdit && definition.create ? ' ' + definition.create : '')
  )
    .split(' ')
    .filter(
      (name) =>
        !(isEdit && ['project_id', 'email'].includes(name)) &&
        !(isEdit && type === 'daily-updates' && name === 'day') &&
        !(
          dev &&
          type === 'bugs' &&
          ['assignee_id', 'status'].includes(name) &&
          !isEdit
        ),
    );
  const uses = (kind) => keys.some((name) => fields[name]?.[1] === kind);
  const projects = useApi(uses('projects') ? 'projects?limit=200' : null);
  const employees = useApi(
    ['employees', 'leads', 'members'].some(uses) ? 'employees?limit=200' : null,
  );
  const departments = useApi(
    uses('departments') ? 'departments?limit=200' : null,
  );
  const sprints = useApi(
    uses('sprints') && values.project_id
      ? 'sprints?limit=200&project=' + values.project_id
      : null,
  );
  const assignments = useApi(
    uses('members') && values.project_id
      ? 'assignments?limit=200&project=' + values.project_id
      : null,
  );
  const source = {
    projects: optionsFor(projects.data),
    employees: optionsFor(employees.data?.filter((e) => e.active)),
    leads: optionsFor(
      employees.data?.filter((e) => e.active && e.role === 'PROJECT_LEAD'),
    ),
    members: optionsFor(
      employees.data?.filter(
        (e) =>
          e.active && assignments.data?.some((a) => a.employee_id === e.id),
      ),
    ),
    departments: optionsFor(departments.data),
    sprints: optionsFor(sprints.data),
  };
  async function save(event) {
    event.preventDefault();
    if (
      type === 'employees' &&
      record?.active &&
      !values.active &&
      !window.confirm('Deactivate this employee’s access?')
    )
      return;
    if (
      type === 'projects' &&
      record?.status !== 'Archived' &&
      values.status === 'Archived' &&
      !window.confirm('Archive this project?')
    )
      return;
    setBusy(true);
    setError('');
    const payload = {};
    for (const name of keys) {
      const kind = fields[name]?.[1],
        value = values[name];
      if (kind === 'list')
        payload[name] = (value || '')
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
      else if (kind === 'number') payload[name] = Number(value);
      else if (kind === 'bool') payload[name] = Boolean(value);
      else if (kind in source) payload[name] = value ? Number(value) : null;
      else payload[name] = value ?? '';
    }
    if (dev && type === 'bugs' && !isEdit)
      Object.assign(payload, { status: 'Open', assignee_id: null });
    try {
      const saved = await send(
        type + (isEdit ? '/' + record.id : ''),
        isEdit ? 'PATCH' : 'POST',
        payload,
      );
      onSaved(saved);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={(isEdit ? 'Edit ' : 'New ') + definition.single}
      onClose={onClose}
    >
      <form onSubmit={save} className="form-grid editor">
        <Notice>
          {error ||
            [projects, employees, departments, sprints, assignments].find(
              (x) => x.error,
            )?.error}
        </Notice>
        <div className="fields">
          {keys.map((name) => {
            const [label, kind] =
              name === 'status'
                ? [
                    'Status',
                    dev
                      ? definition.states.filter((value) =>
                          type === 'tasks'
                            ? value !== 'Done'
                            : ['In Progress', 'Fixed', 'Reopened'].includes(
                                value,
                              ),
                        )
                      : definition.states,
                  ]
                : fields[name];
            const value = values[name] ?? '';
            const change = (value) =>
              setValues((old) => ({
                ...old,
                [name]: value,
                ...(name === 'project_id'
                  ? { assignee_id: null, sprint_id: null }
                  : {}),
              }));
            const input =
              kind === 'textarea' ? (
                <textarea
                  rows={name === 'body' ? 8 : 3}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
              ) : kind === 'bool' ? (
                <input
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) => change(e.target.checked)}
                />
              ) : Array.isArray(kind) || kind in source ? (
                <select
                  value={value}
                  onChange={(e) => change(e.target.value)}
                  required={!['assignee_id', 'sprint_id'].includes(name)}
                >
                  <option value="">
                    {['assignee_id', 'sprint_id'].includes(name)
                      ? 'Unassigned'
                      : 'Select ' + label.toLowerCase()}
                  </option>
                  {(Array.isArray(kind)
                    ? kind.map((item) => [item, roles[item] || item])
                    : source[kind]
                  ).map(([key, text]) => (
                    <option key={key} value={key}>
                      {text}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={kind === 'list' || !kind ? 'text' : kind}
                  min={kind === 'number' ? 0 : undefined}
                  step={
                    ['estimated_hours', 'actual_hours'].includes(name)
                      ? 'any'
                      : undefined
                  }
                  minLength={name === 'password' ? 12 : undefined}
                  required={kind !== 'list'}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
              );
            return (
              <label
                key={name}
                className={
                  kind === 'textarea' ? 'wide' : kind === 'bool' ? 'check' : ''
                }
              >
                {label}
                {input}
              </label>
            );
          })}
        </div>
        <div className="modal-actions">
          <button type="button" className="button outline" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save ' + definition.single}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Detail({ type, row, user, readonly, onClose, onEdit, onChange }) {
  const definition = defs[type],
    dev = user.role === 'DEVELOPER';
  const child = ['tasks', 'bugs'].includes(type)
    ? 'comments'
    : type === 'documents'
      ? 'versions'
      : null;
  const children = useApi(child ? type + '/' + row.id + '/' + child : null);
  const dependencies = useApi(
    type === 'tasks' ? 'tasks/' + row.id + '/dependencies' : null,
  );
  const candidates = useApi(
    type === 'tasks' && !dev && !readonly
      ? 'tasks?limit=200&project=' + row.project_id
      : null,
  );
  const [note, setNote] = useState('');
  const [hours, setHours] = useState('');
  const [dep, setDep] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(null);
  const [confirm, setConfirm] = useState('');
  const edit =
    !readonly &&
    !definition.noEdit &&
    (!definition.admin || user.role === 'ADMIN') &&
    (!dev ||
      ['tasks', 'daily-updates'].includes(type) ||
      (type === 'bugs' && row.assignee_id === user.employee_id));
  async function operate(path, method, payload, success) {
    setBusy(true);
    setError('');
    try {
      await send(path, method, payload);
      setMessage(success);
      setNote('');
      setHours('');
      setDep('');
      children.refresh();
      dependencies.refresh();
      onChange();
      if (confirm) onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
      setConfirm('');
    }
  }
  return (
    <Modal
      title={row.title || row.name || row.employee || definition.title}
      onClose={onClose}
    >
      <div className="detail">
        <Notice>{error}</Notice>
        <Notice kind="success">{message}</Notice>
        {type === 'documents' ? (
          <div className="markdown">
            <Markdown>{version?.body || row.body}</Markdown>
          </div>
        ) : null}
        <dl>
          {definition.edit
            .split(' ')
            .filter((key) => !['body', 'password'].includes(key))
            .map((key) =>
              row[key] != null && row[key] !== '' ? (
                <div key={key}>
                  <dt>{titleFor(key)}</dt>
                  <dd>{renderCell(key, row[key])}</dd>
                </div>
              ) : null,
            )}
          {row.workload !== undefined && (
            <div>
              <dt>Open estimated work</dt>
              <dd>{row.workload} hours</dd>
            </div>
          )}
          {row.projects && (
            <div>
              <dt>Projects</dt>
              <dd>{row.projects.join(', ') || '—'}</dd>
            </div>
          )}
        </dl>
        {edit && (
          <button className="button outline" onClick={onEdit}>
            Edit {definition.single}
          </button>
        )}
        {!readonly && type === 'assignments' && !dev && (
          <button
            className="button outline"
            onClick={() => setConfirm('remove')}
          >
            Remove assignment
          </button>
        )}
        {!readonly &&
          type === 'projects' &&
          user.role === 'ADMIN' &&
          row.status !== 'Archived' && (
            <button
              className="button outline"
              onClick={() => setConfirm('archive')}
            >
              Archive project
            </button>
          )}
        {type === 'projects' && !dev && (
          <a
            className="button outline"
            href={'/workspace/milestones?project=' + row.id}
          >
            View milestones <ArrowRight size={14} />
          </a>
        )}
        {confirm && (
          <div className="notice warn">
            <p>
              {confirm === 'archive'
                ? 'Archive this project?'
                : 'Remove this project assignment?'}
            </p>
            <button className="button outline" onClick={() => setConfirm('')}>
              Cancel
            </button>{' '}
            <button
              disabled={busy}
              className="button primary"
              onClick={() =>
                confirm === 'archive'
                  ? operate(
                      'projects/' + row.id,
                      'PATCH',
                      { status: 'Archived' },
                      'Project archived.',
                    )
                  : operate(
                      'assignments/' + row.id,
                      'DELETE',
                      null,
                      'Assignment removed.',
                    )
              }
            >
              Confirm
            </button>
          </div>
        )}
        {type === 'tasks' && (
          <section className="detail-section">
            <h3>Dependencies</h3>
            <DataState resource={dependencies} empty="No visible dependencies.">
              {(rows) =>
                rows.map((item) => (
                  <p key={item.id}>
                    {item.title} <Badge value={item.status} />
                  </p>
                ))
              }
            </DataState>
            {!readonly && !dev && (
              <form
                className="compact-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  operate(
                    'tasks/' + row.id + '/dependencies',
                    'POST',
                    { depends_on: Number(dep) },
                    'Dependency added.',
                  );
                }}
              >
                <label>
                  Depends on
                  <select
                    value={dep}
                    required
                    onChange={(e) => setDep(e.target.value)}
                  >
                    <option value="">Select task</option>
                    {candidates.data
                      ?.filter((t) => t.id !== row.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                  </select>
                </label>
                <button className="button outline" disabled={busy}>
                  Add
                </button>
              </form>
            )}
          </section>
        )}
        {type === 'tasks' && !readonly && (
          <form
            className="compact-form detail-section"
            onSubmit={(e) => {
              e.preventDefault();
              operate(
                'work-logs',
                'POST',
                {
                  task_id: row.id,
                  day: today(),
                  hours: Number(hours),
                  note: '',
                },
                'Work logged.',
              );
            }}
          >
            <label>
              Log hours
              <input
                type="number"
                min=".1"
                step=".1"
                max="24"
                required
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </label>
            <button className="button outline" disabled={busy}>
              Log work
            </button>
          </form>
        )}
        {child && (
          <section className="detail-section">
            <h3>{child === 'comments' ? 'Comments' : 'Version history'}</h3>
            <DataState
              resource={children}
              empty={
                child === 'comments'
                  ? 'No comments yet.'
                  : 'No versions available.'
              }
            >
              {(rows) =>
                rows.map((item) => (
                  <article className="comment" key={item.id}>
                    <strong>{item.author}</strong>{' '}
                    <small>{prettyDate(item.created_at)}</small>
                    {child === 'comments' ? (
                      <p>{item.body}</p>
                    ) : (
                      <button
                        className="inline"
                        onClick={() =>
                          setVersion(version?.id === item.id ? null : item)
                        }
                      >
                        {version?.id === item.id ? 'Show current' : item.title}
                      </button>
                    )}
                  </article>
                ))
              }
            </DataState>
            {child === 'comments' && !readonly && (
              <form
                className="compact-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  operate(
                    type + '/' + row.id + '/' + child,
                    'POST',
                    { body: note },
                    'Comment added.',
                  );
                }}
              >
                <label>
                  Add a comment
                  <input
                    required
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                <button className="button primary" disabled={busy}>
                  Post
                </button>
              </form>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
export function Records({ type, user, readonly, label }) {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(''),
    [department, setDepartment] = useState(''),
    [role, setRole] = useState(''),
    [category, setCategory] = useState(''),
    [page, setPage] = useState(1);
  const [editor, setEditor] = useState(null),
    [message, setMessage] = useState('');
  const def = defs[type],
    dev = user.role === 'DEVELOPER';
  const project = params.get('project') || '';
  const selections = useApi(
    def.edit.includes('project_id') ? 'projects?limit=200' : null,
  );
  const departments = useApi(
    type === 'employees' ? 'departments?limit=200' : null,
  );
  const query = new URLSearchParams({
    q,
    page,
    limit: 12,
    ...(project ? { project } : {}),
    ...(department ? { department } : {}),
    ...(role ? { role } : {}),
    ...(category ? { category } : {}),
  });
  const list = useApi(type + '?' + query);
  const detail = useApi(
    params.get('id') ? type + '/' + params.get('id') : null,
  );
  const selected =
    list.data?.find((row) => String(row.id) === params.get('id')) ||
    detail.data;
  function select(key, value) {
    const copy = new URLSearchParams(params);
    if (value) copy.set(key, value);
    else copy.delete(key);
    setParams(copy);
  }
  const allowCreate =
    !readonly &&
    (!def.admin || user.role === 'ADMIN') &&
    (!dev || ['daily-updates', 'bugs'].includes(type));
  function refresh() {
    list.refresh();
    detail.refresh();
  }
  const columns = def.columns.split(' ');
  return (
    <>
      <PageTitle title={label || def.title} subtitle={def.sub} art={def.art}>
        {allowCreate && (
          <button
            className="button primary"
            onClick={() => setEditor({ record: null })}
          >
            <Plus size={18} /> New {def.single}
          </button>
        )}
      </PageTitle>
      <Notice kind="success">{message}</Notice>
      <section className="panel records-panel">
        <div className="filters">
          {!['assignments', 'daily-updates'].includes(type) && (
            <label className="search">
              <Search size={17} />
              <input
                aria-label={'Search ' + def.title}
                placeholder={'Search ' + def.title.toLowerCase() + '…'}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          )}
          {def.edit.includes('project_id') && (
            <select
              aria-label="Filter by project"
              value={project}
              onChange={(e) => {
                select('project', e.target.value);
                setPage(1);
              }}
            >
              <option value="">All projects</option>
              {selections.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          {type === 'employees' && (
            <>
              <select
                aria-label="Filter department"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All departments</option>
                {departments.data?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter role"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All roles</option>
                {Object.entries(roles).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
            </>
          )}
          {type === 'documents' && (
            <select
              aria-label="Filter category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </div>
        <DataState resource={list}>
          {(rows) => (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {columns.map((key) => (
                      <th key={key}>{titleFor(key)}</th>
                    ))}
                    <th>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      {columns.map((key, index) => (
                        <td key={key}>
                          {index === 0 ? (
                            <button
                              onClick={() => select('id', row.id)}
                              className="row-link"
                            >
                              {type === 'employees' && (
                                <span className="avatar small">
                                  {initials(row.name)}
                                </span>
                              )}
                              {renderCell(key, row[key])}
                            </button>
                          ) : (
                            renderCell(key, row[key])
                          )}
                        </td>
                      ))}
                      <td>
                        <button
                          className="icon"
                          aria-label={'Open ' + def.single}
                          onClick={() => select('id', row.id)}
                        >
                          <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DataState>
        <div className="pagination">
          <span>{list.meta?.total ?? 0} records</span>
          <button
            className="icon"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft size={17} />
          </button>
          <span>Page {page}</span>
          <button
            className="icon"
            aria-label="Next page"
            disabled={page * 12 >= (list.meta?.total || 0)}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </section>
      {params.get('id') && detail.error && (
        <Notice>
          {detail.error}{' '}
          <button className="inline" onClick={() => select('id', '')}>
            Dismiss
          </button>
        </Notice>
      )}
      {selected && !editor && (
        <Detail
          type={type}
          row={selected}
          user={user}
          readonly={readonly}
          onClose={() => select('id', '')}
          onEdit={() => setEditor({ record: selected })}
          onChange={refresh}
        />
      )}
      {editor && (
        <Editor
          type={type}
          user={user}
          record={editor.record}
          defaults={project ? { project_id: project } : {}}
          onClose={() => setEditor(null)}
          onSaved={(row) => {
            setEditor(null);
            select('id', row.id);
            setMessage('Saved successfully.');
            refresh();
          }}
        />
      )}
    </>
  );
}
export function Board({ user, readonly }) {
  const projects = useApi('projects?limit=200');
  const [project, setProject] = useState('');
  const list = useApi(
    project ? 'tasks?limit=200&project=' + project : 'tasks?limit=200',
  );
  const [dragged, setDragged] = useState(null),
    [target, setTarget] = useState(null),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  async function move(task, status) {
    if (!task || task.status === status || readonly || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await send('tasks/' + task.id, 'PATCH', { status });
      setMessage('Moved to ' + status + '.');
      list.refresh();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Kanban Board"
        subtitle="Move cards between stages or choose a status from the card."
        art="sprint-collaboration"
      />
      <Notice>{error}</Notice>
      <Notice kind="success">{message}</Notice>
      <div className="filters">
        <select
          aria-label="Filter by project"
          value={project}
          onChange={(e) => setProject(e.target.value)}
        >
          <option value="">All projects</option>
          {projects.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <DataState resource={list}>
        {(rows) => (
          <div className="board">
            {statuses.map((status) => {
              const group = rows.filter((row) => row.status === status);
              return (
                <section
                  key={status}
                  className={'lane ' + (target === status ? 'drop-target' : '')}
                  onDragOver={(event) => {
                    if (dragged) {
                      event.preventDefault();
                      setTarget(status);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    move(dragged, status);
                    setDragged(null);
                    setTarget(null);
                  }}
                >
                  <div className="lane-title">
                    <h2>{status}</h2>
                    <span>{group.length}</span>
                  </div>
                  {group.map((task) => (
                    <article
                      key={task.id}
                      className="task-card"
                      draggable={!readonly && !busy}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(
                          'text/plain',
                          String(task.id),
                        );
                        setDragged(task);
                      }}
                      onDragEnd={() => {
                        setDragged(null);
                        setTarget(null);
                      }}
                    >
                      <div>
                        <small>NX-{task.id}</small>
                        <Badge
                          value={task.blocked ? 'Blocked' : task.priority}
                        />
                      </div>
                      <a href={'/workspace/tasks?id=' + task.id}>
                        {task.title}
                      </a>
                      <p>{task.assignee || 'Unassigned'}</p>
                      <small>
                        {task.estimated_hours}h · {prettyDate(task.due_date)}
                      </small>
                      <div className="chips">
                        {task.labels.map((label) => (
                          <small key={label}>{label}</small>
                        ))}
                      </div>
                      {!readonly && (
                        <select
                          aria-label={'Move ' + task.title}
                          value={task.status}
                          disabled={busy}
                          onChange={(e) => move(task, e.target.value)}
                        >
                          {statuses.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        )}
      </DataState>
    </>
  );
}
