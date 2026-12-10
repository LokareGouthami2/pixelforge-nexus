# REST API

All paths use the `/api` prefix. Responses contain `data`, and collection routes supporting pagination return `meta` with page, limit and the matching count. Failures contain `error` and may include validation `details`. Browser clients use the same-origin session cookie.

| Routes | Methods and behavior |
| --- | --- |
| `/health`, `/auth/demo` | GET database readiness and demo flags |
| `/auth/login`, `/auth/logout`, `/auth/me` | POST credentials, POST session revoke, GET active identity |
| `/employees`, `/departments`, `/projects` | GET collection or record, ADMIN POST and PATCH |
| `/assignments` | GET collection or record, ADMIN or PROJECT_LEAD POST and DELETE within scope |
| `/milestones`, `/sprints` | GET collection or record, ADMIN or PROJECT_LEAD POST and PATCH within scope |
| `/tasks` | GET collection or record, leads and admins POST and PATCH. Developers PATCH only their own status through review/testing. |
| `/tasks/:id/comments`, `/bugs/:id/comments` | GET and POST comments |
| `/tasks/:id/dependencies` | GET dependencies, lead/admin POST dependency ID |
| `/bugs` | GET collection or record, POST report and PATCH status/assignment under role rules |
| `/documents`, `/documents/:id/versions` | GET document and versions, lead/admin POST and PATCH documents |
| `/daily-updates` | GET permitted entries, POST and author PATCH |
| `/work-logs` | GET personal log entries, POST time and note for authorized task |
| `/notifications`, `/activity`, `/settings` | GET scoped records and preferences, notifications PATCH with optional ID, settings PATCH with theme |
| `/analytics`, `/reports` | GET role-scoped metrics; optional `project`, `from`, `to` parameters |
| `/ai/status`, `/ai/conversations`, `/ai/conversations/:id` | GET AI availability and private history |
| `/ai/generate`, `/ai/messages/:id/save`, `/ai/messages/:id/import` | POST generate, save or import output |

Collection filters include `q`, `page`, `limit` (maximum 200), `project` for project resources, `department` and `role` for employees, and `category` for documents. Dates use ISO YYYY-MM-DD. IDs must be positive integers. Unknown or out-of-scope records return 404. Missing sessions return 401, prohibited actions 403, invalid fields 400 and conflicting relationships 409.

Reports retain current-state snapshots for milestone progress and workload. Date ranges filter tasks by due date, bugs by report date and sprints by overlap.
