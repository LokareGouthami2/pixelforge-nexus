# Architecture

React and React Router render a public landing page, login and protected workspaces. Role-aware menus share record, form and chart components. The frontend uses manual CSS, original WebP illustrations, Lucide icons and Recharts. Reduced-motion preferences disable ambient movement and parallax.

Express serves the Vite production build and same-origin JSON APIs. It validates writes with Zod, configures Helmet and rate limits, and centralizes error responses. bcrypt hashes passwords. An eight-hour JWT in an HTTP-only cookie identifies a persisted session that can be revoked independently. Active status and role are read from PostgreSQL on authenticated requests.

Project scope is evaluated on the server. Administrators access the organization. Project leads scope to the assigned lead project records. Developers scope to project memberships and their assigned tasks. The database uses parameterized queries and foreign keys. Project-level mutations, activity logs, document versions and notifications use transactions.

The analytics service calculates metrics from database records. Project progress uses weighted milestones. Sprint points come from assigned tasks, and the workload chart totals estimated hours for active, non-backlog work. Historical burndown is reconstructed from current sprint membership and task completion dates. It is an operational view of present sprint scope.

The AI service sends scoped project context to Gemini and validates the response before storing conversations. Imports require user action and applicable project permissions.
