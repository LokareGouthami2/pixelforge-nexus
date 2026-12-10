# Test report

## Passed

| Check | Result |
| --- | --- |
| Production frontend build | Vite compiled the landing page, workspace and chart bundles. Express served the built app, all 12 illustrations and direct React Router routes. |
| Database and seed | PostgreSQL passed health checks. The preview contains 30 employees, 6 projects, 96 tasks, 18 sprints, 24 bugs and 18 documents. |
| API integration | Seven Node test results passed. Coverage includes all three demo accounts, invalid credentials, independent session revocation, project scope, developer privilege rejection, employee creation and editing, project creation and editing, project assignments, milestones, sprint edits, task review and approval, time logging, bug reporting and resolution, document versions, inbox updates and analytics. |
| Browser smoke | Headless Chromium passed Administrator, Project Lead and Developer flows. Checks included login, logout, the public interactive preview, employee form access, drag-and-drop and saved Kanban status after refresh, task details and mobile bug tracking. Tablet and mobile horizontal overflow checks passed. |
| Production security behavior | Local production-mode tests verified the HttpOnly and Secure session cookie attributes, demo write restrictions, database health and SPA route fallback. |
| Gemini integration contract | Simulated Gemini responses exercised all seven agent modes, structured validation, private message history, saving, task import, duplicate-import rejection, rate limiting and provider failures. Without configuration the API returns service unavailable. |

## Resolved during testing

The initial analytics query used a conflicting SQL alias. A mobile table accessibility label escaped the scrolling table container and widened the viewport. During chart code splitting, a date formatter needed to move into a shared module. Each issue was corrected and retested.

## Untested

Live Gemini output quality and model/key compatibility, a public Render deployment, a Neon cloud connection, and provider-specific free-tier behavior require configured external accounts. Automated browser coverage used Chromium on desktop, tablet and mobile-sized viewports. A cross-browser or assistive-technology audit and a production load test were outside the verification performed.
