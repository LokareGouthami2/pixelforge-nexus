<div align="center">

<img src="client/public/brand.svg" width="64" alt="PixelForge Nexus logo">

# PixelForge Nexus

### Where Ideas Become Software.

**Intelligent software project and engineering team management**  
Developed by **Ananta Bodha Tech** · Gouthami Lokare

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_PixelForge-7C3AED?style=for-the-badge)](https://pixelforge-nexus-qfi6.onrender.com/)
[![React](https://img.shields.io/badge/React-Frontend-149ECA?style=flat-square)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?style=flat-square)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square)](https://www.postgresql.org/)
[![Gemini](https://img.shields.io/badge/Gemini-Optional_AI-8E75F7?style=flat-square)](https://ai.google.dev/)

<img src="client/public/illustrations/landing-studio.webp" alt="PixelForge Nexus illustrated software engineering studio">

[Live website](https://pixelforge-nexus-qfi6.onrender.com/) · [Explore demo](https://pixelforge-nexus-qfi6.onrender.com/login) · [Demo guide](docs/CLIENT_DEMO_GUIDE.md)

</div>

## About the product

PixelForge Nexus is a full-stack project and engineering management platform for software companies, development agencies and technology teams. It brings project portfolios, team allocation, sprint planning, task workflows, bug tracking, technical documentation and delivery analytics into one role-based workspace.

The platform uses database-backed operational metrics instead of hardcoded dashboard values, and includes an optional Gemini integration for planning, risk analysis, reporting and developer support.

## Explore the live demo

Choose Administrator, Project Lead or Developer on the login page for one-click access to **Nexora Digital Systems Pvt. Ltd.**, a fictional Bengaluru-based software company. All demonstration data is fictional.

| Demo role | Email |
| --- | --- |
| Administrator | `admin@nexora.example` |
| Project Lead | `lead@nexora.example` |
| Developer | `developer@nexora.example` |

Public demo password: `NexusDemo@2026` (only for the demonstration accounts).

**The hosted demo is read-only to protect shared records.** Operational writes and AI generation require a configured writable private deployment. The free web service may take time to wake after inactivity.

## Three connected workspaces

| Administrator | Project Lead | Developer |
| --- | --- | --- |
| ![Admin command center](client/public/illustrations/admin-command-center.webp) | ![Lead planning studio](client/public/illustrations/lead-planning-studio.webp) | ![Developer workstation](client/public/illustrations/developer-workstation.webp) |
| Organization oversight, employees, departments, project portfolio, resource allocation and analytics | Assigned projects, team members, sprint planning, Kanban board, task review, documentation and reports | Assigned tasks, project membership, daily updates, work logs, bug reporting, documentation and notifications |

## Platform features

- **Project portfolio:** project owners, deadlines, weighted milestones, status, priorities and health.
- **Team and resource management:** employees, skills, department structure, capacity and allocation.
- **Agile delivery:** sprints, Kanban task tracking, priorities, dependencies, comments, review workflows, velocity and burndown.
- **Bug tracking:** severities, reproduction steps, assignments, resolution and retesting.
- **Technical knowledge base:** searchable Markdown documentation with version history and project-level permissions.
- **Reporting:** charts calculated from database records, filtering, CSV export and printable reports.
- **Collaboration:** persistent notifications, activity history and daily work updates.
- **Security:** server-enforced role and project-level permissions, hashed passwords, HTTP-only session cookies, request validation, rate limits and parameterized SQL.

## Illustrated product experience

The following original in-app illustration assets are used throughout the interface. They are design artwork, not screenshots of the running application.

| Login workspace | Project portfolio |
| --- | --- |
| ![Login workspace](client/public/illustrations/login-workspace.webp) | ![Project universe](client/public/illustrations/project-universe.webp) |
| **Sprint collaboration** | **Engineering team** |
| ![Sprint collaboration](client/public/illustrations/sprint-collaboration.webp) | ![Engineering team](client/public/illustrations/engineering-team.webp) |
| **Debugging lab** | **Documentation library** |
| ![Debugging lab](client/public/illustrations/debugging-lab.webp) | ![Documentation library](client/public/illustrations/documentation-library.webp) |
| **AI intelligence core** | **Analytics center** |
| ![AI intelligence core](client/public/illustrations/ai-intelligence-core.webp) | ![Analytics center](client/public/illustrations/analytics-center.webp) |

The design pairs cinematic WebP illustrations with manual CSS, accessible navigation, responsive layouts, dark and light themes, and reduced-motion support.

## AI intelligence

Seven optional Gemini-powered assistants use role-scoped project context, structured response validation and user-reviewed outputs.

| Assistant | Purpose |
| --- | --- |
| AI Project Manager | Draft roadmaps, milestones and resource plans |
| AI Task Planner | Convert requirements into tasks and acceptance criteria |
| AI Resource Manager | Recommend assignees using skills and workload |
| AI Risk Analyst | Identify delivery risks and suggest mitigations |
| AI Documentation Agent | Draft editable technical documentation |
| AI Report Generator | Summarize project records |
| AI Developer Assistant | Explain tasks, testing and implementation approaches |

Live AI requires a valid server-side Gemini API key, compatible model and writable workspace. The public demo does not make live AI calls. The core platform works independently of AI.

## Demo organization

| Employees | Projects | Tasks | Sprints | Bugs | Documents |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 30 | 6 | 96 | 18 | 24 | 18 |

The seeded organization contains five departments and six fictional projects: MediSync Cloud, FinEdge Analytics, ShopSphere Commerce, LearnBridge AI, CloudOps Sentinel and SecureFlow Enterprise.

## Technology and architecture

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, manual CSS, Lucide, Recharts |
| Backend | Node.js 22+, Express, REST APIs, Zod |
| Database | PostgreSQL, node-postgres (pg), SQL migrations |
| Authentication | bcrypt, JWT, persisted sessions, secure cookies |
| AI | Optional Google Gemini API |
| Hosting | Render web service and Neon PostgreSQL |
| Testing | Node test runner, Playwright browser smoke tests |

```mermaid
flowchart TD
  U[Admin / Project Lead / Developer] --> F[React + Vite]
  F --> A[Express REST API]
  A --> S[Authentication and role checks]
  S --> D[(PostgreSQL on Neon)]
  S --> G[Optional Gemini AI]
```

Express serves both the production frontend and same-origin API. SQL migrations and fictional demo seeding run at startup; the core app uses persistent records and scoped server-side queries.

## Run locally

Prerequisites: Node.js 22 or later, npm and PostgreSQL.

```bash
git clone https://github.com/LokareGouthami2/pixelforge-nexus.git
cd pixelforge-nexus
npm ci
```

Copy `.env.example` to `.env` locally. Configure the following outside Git:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Random secret of at least 32 characters |
| `DEMO_MODE` | Enable fictional demo seed |
| `DEMO_READ_ONLY` | Restrict public demo writes |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Optional server-side AI credentials |

```bash
npm run build
npm start
```

Open [http://localhost:5000](http://localhost:5000). For a private organization, use a separate empty database and follow the [local setup guide](docs/LOCAL_SETUP.md). Never commit real API keys, database credentials or signing secrets.

## Deployment and verification

- **Live app:** [pixelforge-nexus-qfi6.onrender.com](https://pixelforge-nexus-qfi6.onrender.com/)
- **Hosting:** Render free Node web service, Singapore.
- **Database:** separate Neon PostgreSQL project, Singapore.
- **Build:** `npm ci --include=dev && npm run build`
- **Start:** `npm start`
- **Health endpoint:** [API health](https://pixelforge-nexus-qfi6.onrender.com/api/health)

On 10 December 2026, the live Render deployment, PostgreSQL seed counts and all three public demo login flows were verified. The repository's [test report](docs/TEST_REPORT.md) documents local integration and browser tests, including simulated AI responses. Live Gemini generation and production load testing remain unverified. Free hosting is subject to provider quotas and policies.

## Project documentation

| Guide | Contents |
| --- | --- |
| [Project explanation](docs/PROJECT_EXPLANATION.md) | Product scope and purpose |
| [Architecture](docs/ARCHITECTURE.md) | Frontend, backend and security |
| [Database schema](docs/DATABASE_SCHEMA.md) | Tables and relationships |
| [API documentation](docs/API_DOCUMENTATION.md) | REST API routes |
| [Local setup](docs/LOCAL_SETUP.md) | Development environment |
| [Client demo](docs/CLIENT_DEMO_GUIDE.md) | Role-based demo walkthrough |
| [AI agent guide](docs/AI_AGENT_GUIDE.md) | Assistant configuration and usage |
| [Test report](docs/TEST_REPORT.md) | Test coverage and limitations |
| [GitHub guide](docs/GITHUB_GUIDE.md) | Repository workflow |
| [Deployment guide](docs/DEPLOYMENT_GUIDE.md) | Render and Neon setup |
| [Interview guide](docs/INTERVIEW_GUIDE.md) | Technical explanation |

---

<div align="center">

**PixelForge Nexus**  
Where Ideas Become Software.  
Developed by **Ananta Bodha Tech**

[Explore the platform](https://pixelforge-nexus-qfi6.onrender.com/) · [GitHub profile](https://github.com/LokareGouthami2)

</div>
