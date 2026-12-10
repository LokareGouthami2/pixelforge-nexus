import bcrypt from 'bcryptjs';
import { insert, transaction } from './db.js';

const departments = [
  'Engineering',
  'Product and Project Management',
  'Quality Assurance',
  'UI/UX Design',
  'Cloud and DevOps',
];
const staff = [
  [
    'Arjun Mehta',
    'Chief Technology Officer',
    1,
    'Architecture,Engineering leadership',
  ],
  ['Priya Sharma', 'Engineering Manager', 1, 'Capacity planning,Delivery'],
  ['Rahul Verma', 'Senior Project Manager', 1, 'Agile,Stakeholder management'],
  ['Sneha Reddy', 'AI Project Lead', 0, 'Python,AI'],
  ['Vikram Rao', 'Full-Stack Project Lead', 0, 'React,Node.js'],
  ['Ananya Patel', 'Mobile Project Lead', 0, 'Flutter,Mobile architecture'],
  ['Karthik Iyer', 'Cloud Project Lead', 4, 'Docker,Cloud architecture'],
  ['Neha Gupta', 'Quality Assurance Lead', 2, 'Playwright,QA strategy'],
  ['Aditya Kumar', 'Senior Full-Stack Developer', 0, 'React,Node.js'],
  ['Riya Desai', 'Frontend Developer', 0, 'CSS,Accessibility'],
  ['Sandeep Nair', 'Backend Developer', 0, 'Node.js,PostgreSQL'],
  ['Kavya Rao', 'React Developer', 0, 'React,Recharts'],
  ['Rohan Shah', 'Python Developer', 0, 'Python,FastAPI'],
  ['Meera Joshi', 'AI Engineer', 0, 'Python,Gemini'],
  ['Nikhil Shetty', 'Machine Learning Engineer', 0, 'Python,Forecasting'],
  ['Pooja Kulkarni', 'Data Analyst', 0, 'SQL,Dashboards'],
  ['Akash Singh', 'Database Engineer', 0, 'PostgreSQL,Data modeling'],
  ['Divya Menon', 'UI/UX Designer', 3, 'Figma,Accessibility'],
  ['Varun Bhat', 'Product Designer', 3, 'Figma,Prototyping'],
  ['Ishita Roy', 'Frontend Developer', 0, 'React,CSS'],
  ['Manish Jain', 'Android Developer', 0, 'Kotlin,Android'],
  ['Aditi Mishra', 'Flutter Developer', 0, 'Flutter,Dart'],
  ['Harsha Gowda', 'DevOps Engineer', 4, 'Docker,CI/CD'],
  ['Shreya Das', 'Cloud Engineer', 4, 'Terraform,Observability'],
  ['Deepak Yadav', 'Security Engineer', 4, 'IAM,Threat modeling'],
  ['Simran Kaur', 'QA Engineer', 2, 'Regression testing,Playwright'],
  ['Abhishek Rao', 'Automation Tester', 2, 'Playwright,CI/CD'],
  ['Tanvi Patil', 'Software Tester', 2, 'Manual testing,Accessibility'],
  ['Siddharth Bose', 'Junior Developer', 0, 'React,TypeScript'],
  ['Nandini Hegde', 'Software Engineer', 0, 'Node.js,PostgreSQL'],
];
const projects = [
  [
    'MediSync Cloud',
    'Horizon Healthcare',
    'Healthcare Management SaaS',
    'React,Node.js,PostgreSQL',
    78,
    'High',
    'In Progress',
    'Patient management,Appointment scheduling,Hospital dashboard,Medical record management',
    [8, 9, 10, 16, 25],
  ],
  [
    'FinEdge Analytics',
    'Vertex Financial Services',
    'Financial Analytics Platform',
    'Python,FastAPI,React,PostgreSQL',
    62,
    'High',
    'In Progress',
    'Financial analytics,Automated reporting,Forecasting,Data visualization',
    [12, 14, 15, 16, 26],
  ],
  [
    'ShopSphere Commerce',
    'UrbanCart Retail',
    'E-Commerce Platform',
    'React,Node.js,PostgreSQL',
    91,
    'Medium',
    'Testing',
    'Product management,Shopping cart,Order management,Customer dashboard',
    [11, 17, 19, 28, 27],
  ],
  [
    'LearnBridge AI',
    'BrightPath Education',
    'AI Education Platform',
    'React,Python,Gemini API',
    45,
    'High',
    'In Progress',
    'AI tutor,Personalized learning,Student dashboard,Learning analytics',
    [13, 18, 20, 21, 27],
  ],
  [
    'CloudOps Sentinel',
    'Nimbus Infrastructure',
    'Cloud Monitoring Platform',
    'Node.js,PostgreSQL,Docker',
    34,
    'Critical',
    'In Progress',
    'Infrastructure monitoring,Incident management,System alerts,Cloud analytics',
    [22, 23, 24, 29, 8],
  ],
  [
    'SecureFlow Enterprise',
    'Apex Enterprise Solutions',
    'Enterprise Workflow and Security Platform',
    'React,Node.js,PostgreSQL',
    85,
    'High',
    'Review',
    'Workflow automation,Access management,Audit logging,Security monitoring',
    [10, 16, 24, 25, 29],
  ],
];
const date = (offset) =>
  new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
export async function seed(existingClient) {
  if (process.env.DEMO_MODE !== 'true') return;
  const load = async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(995133)');
    if (
      (await client.query("SELECT 1 FROM employees WHERE code='NX001'"))
        .rowCount
    )
      return;
    const ids = [];
    for (const name of departments)
      ids.push((await insert(client, 'departments', { name })).id);
    const employees = [];
    const users = [];
    const demoHash = await bcrypt.hash('NexusDemo@2026', 12);
    for (const [
      index,
      [name, designation, department, skills],
    ] of staff.entries()) {
      const email =
        ({ 0: 'admin', 2: 'lead', 8: 'developer' }[index] ||
          name.toLowerCase().replace(' ', '.')) + '@nexora.example';
      employees.push(
        (
          await insert(client, 'employees', {
            code: 'NX' + String(index + 1).padStart(3, '0'),
            name,
            email,
            designation,
            department_id: ids[department],
            skills: skills.split(','),
            experience:
              index < 2
                ? 14 - index
                : index < 8
                  ? 9
                  : index === 28
                    ? 1
                    : 3 + (index % 6),
            joined: date(-120 - index * 43),
            capacity: index % 7 === 0 ? 32 : 40,
          })
        ).id,
      );
      const hash = [0, 2, 8].includes(index)
        ? demoHash
        : await bcrypt.hash(crypto.randomUUID(), 10);
      users.push(
        (
          await insert(client, 'users', {
            employee_id: employees[index],
            email,
            password_hash: hash,
            role:
              index < 2 ? 'ADMIN' : index < 8 ? 'PROJECT_LEAD' : 'DEVELOPER',
          })
        ).id,
      );
    }
    for (const [
      index,
      [
        name,
        clientName,
        type,
        stack,
        progress,
        priority,
        status,
        features,
        members,
      ],
    ] of projects.entries()) {
      const lead = index + 2;
      const p = await insert(client, 'projects', {
        name,
        client: clientName,
        type,
        stack: stack.split(','),
        description: `Deliver ${type.toLowerCase()} for ${clientName}. Initial scope includes ${features.toLowerCase()}.`,
        lead_id: employees[lead],
        start_date: date(-48),
        due_date: date(4 + index * 7),
        priority,
        status,
      });
      for (const member of [lead, ...members])
        await insert(client, 'project_assignments', {
          project_id: p.id,
          employee_id: employees[member],
        });
      for (const [title, weight, complete, offset] of [
        ['Build product baseline', progress, true, -7],
        ['Validate release and handover', 100 - progress, false, 4 + index * 7],
      ]) {
        await insert(client, 'milestones', {
          project_id: p.id,
          title,
          weight,
          complete,
          due_date: date(offset),
        });
      }
      const sprints = [];
      for (const [label, start, end, status] of [
        ['Foundation', -22, -9, 'Complete'],
        ['Product delivery', -8, 5, 'Active'],
        ['Release readiness', 6, 19, 'Planned'],
      ]) {
        sprints.push(
          await insert(client, 'sprints', {
            project_id: p.id,
            name: label,
            goal: `Advance ${name} through ${label.toLowerCase()}.`,
            start_date: date(start),
            end_date: date(end),
            status,
            retrospective:
              status === 'Complete'
                ? 'Contract reviews reduced handoff time. Add acceptance criteria before the next planning session.'
                : '',
          }),
        );
      }
      for (const [featureIndex, feature] of features.split(',').entries()) {
        const templates = [
          'Define data model',
          'Implement service endpoint',
          'Build user interface',
          'Validate edge cases',
        ];
        for (const [stage, action] of templates.entries()) {
          const rank = featureIndex * 4 + stage;
          const sprintIndex = rank < 5 ? 0 : rank < 13 ? 1 : 2;
          const state =
            rank < 5
              ? 'Done'
              : rank > 12
                ? 'Backlog'
                : [
                    'In Progress',
                    'Code Review',
                    'Done',
                    'Testing',
                    'To Do',
                    'In Progress',
                    'To Do',
                    'Code Review',
                  ][rank - 5];
          const task = await insert(client, 'tasks', {
            project_id: p.id,
            sprint_id: sprints[sprintIndex].id,
            title: `${action} for ${feature.toLowerCase()}`,
            description: `Cover authorized user workflows for ${feature.toLowerCase()}. Verify successful and invalid inputs, record acceptance results, and document any rollout dependencies.`,
            assignee_id: employees[members[rank % members.length]],
            created_by: users[lead],
            priority: ['High', 'Medium', 'Medium', 'Low'][stage],
            status: state,
            estimated_hours: 4 + stage * 3,
            actual_hours:
              state === 'Done'
                ? 5 + stage * 3
                : state === 'In Progress'
                  ? 3
                  : 0,
            story_points: [2, 3, 5, 3][stage],
            start_date: date(rank < 5 ? -22 : -8),
            due_date: date(
              rank < 5
                ? -10
                : rank -
                    8 +
                    (index === 0 || index === 3 || index === 4 ? 0 : 7),
            ),
            completed_at: state === 'Done' ? date(rank < 5 ? -12 : -3) : null,
            labels: [['architecture', 'backend', 'frontend', 'quality'][stage]],
            blocked: rank === 9 && [0, 3, 4].includes(index),
          });
          if (stage === 0)
            await insert(client, 'task_comments', {
              task_id: task.id,
              author_id: users[lead],
              body: 'Confirm the acceptance criteria during the next team sync.',
            });
          else
            await insert(client, 'task_dependencies', {
              project_id: p.id,
              task_id: task.id,
              depends_on: task.id - 1,
            });
          if (rank === 6)
            await insert(client, 'notifications', {
              user_id: users[members[rank % members.length]],
              message: `Review requested for ${task.title}`,
              href: `/workspace/tasks?id=${task.id}`,
            });
        }
        const bugSymptoms = [
          'Date filter resets on refresh',
          'Empty result shows a stale total',
          'Retry creates duplicate rows',
          'Keyboard focus is lost on close',
        ];
        await insert(client, 'bugs', {
          project_id: p.id,
          title: `${feature}: ${bugSymptoms[featureIndex]}`,
          description: `Regression observed while validating ${feature.toLowerCase()} in staging.`,
          steps: `1. Open ${feature}.\n2. Enter a valid record or filter.\n3. Repeat the action after refreshing.`,
          expected:
            'The selected state persists and the visible results match the saved record.',
          actual: bugSymptoms[featureIndex],
          severity: ['Major', 'Moderate', 'Critical', 'Minor'][featureIndex],
          priority: ['High', 'Medium', 'Critical', 'Low'][featureIndex],
          reporter_id: users[lead],
          assignee_id: employees[members[featureIndex]],
          status: [
            'Open',
            'In Progress',
            index % 2 ? 'Closed' : 'Assigned',
            'Retesting',
          ][featureIndex],
          created_at: date(-6 + featureIndex),
          resolved_at:
            featureIndex === 3 || (featureIndex === 2 && index % 2)
              ? date(-1)
              : null,
          resolution:
            featureIndex === 2 && index % 2
              ? 'Added idempotency handling and verified repeated requests.'
              : '',
        });
      }
      for (const [category, title, body] of [
        [
          'System Architecture',
          'Service architecture',
          'The web client calls the API over HTTPS. The service validates project membership before reading data. PostgreSQL stores operational records with point-in-time recovery configured at the provider.',
        ],
        [
          'API Documentation',
          'API integration notes',
          'Use JSON request bodies and request identifiers. Validate expected response codes and check access with an account assigned to the project.',
        ],
        [
          'Testing Report',
          'Release verification checklist',
          '- Verify a standard user journey end to end.\n- Test empty states and keyboard navigation.\n- Record regressions and obtain lead approval before release.',
        ],
      ]) {
        const values = {
          project_id: p.id,
          title,
          category,
          body: `# ${title}\n\n${body}\n\nScope: ${features.replaceAll(',', ', ')}.`,
          author_id: users[lead],
        };
        const doc = await insert(client, 'documents', values);
        const { project_id, ...version } = values;
        await insert(client, 'document_versions', {
          ...version,
          document_id: doc.id,
        });
      }
      await insert(client, 'activity_logs', {
        actor_id: users[lead],
        project_id: p.id,
        action: 'planned the active sprint for',
        record_type: 'projects',
        record_id: p.id,
      });
      await insert(client, 'daily_updates', {
        project_id: p.id,
        user_id: users[members[0]],
        day: date(-1),
        completed: 'Validated the data model and reviewed acceptance criteria.',
        next_steps: 'Implement the first service endpoint.',
        blockers: '',
      });
      await insert(client, 'notifications', {
        user_id: users[lead],
        message: `${name} entered ${status.toLowerCase()}`,
        href: `/workspace/projects?id=${p.id}`,
      });
    }
  };
  if (existingClient) await load(existingClient);
  else await transaction(load);
}
