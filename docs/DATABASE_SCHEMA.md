# Database schema

The source of truth is `server/database/migrations/`. Startup runs outstanding SQL migrations under a PostgreSQL advisory transaction lock, then loads demo data when enabled.

| Area | Tables and relationships |
| --- | --- |
| Organization | `departments` → `employees` → `users`, with a unique user per employee |
| Sessions | `user_sessions` belongs to a user, with an expiration timestamp |
| Delivery | `projects` references a lead employee. `project_assignments` links employees and projects. `milestones` records weighted checkpoints. `sprints` belongs to a project. |
| Execution | `tasks` belongs to a project and optional sprint within that project. `task_dependencies`, `task_comments` and `task_status_history` link to tasks. |
| Defects | `bugs` links a project, reporter and optional employee assignee. `bug_comments` links comments to defects. |
| Knowledge | `documents` belongs to a project and author. `document_versions` records the title, category, body and editing author. |
| Activity | `daily_updates` stores one update per member, project and day. `work_logs` records time against a task. `notifications` and `activity_logs` store user inbox and audit entries. |
| AI and preferences | `ai_conversations` owns `ai_messages`. `ai_generated_reports` stores saved output references. `ai_imports` prevents importing the same output kind twice. `user_settings` stores the theme. |

Indexes support project lookups, assignments, task status and due dates, project bug severity, document category, inbox lookups, activity and AI history. The schema constrains statuses, ranges, unique records and cross-project relationships for sprints and dependencies.
