# PixelForge Nexus

**Where Ideas Become Software.** Developed by **Ananta Bodha Tech**.

PixelForge Nexus gives software teams a project portfolio, role-based workspaces, persistent task and sprint workflows, bug tracking, technical documentation, reporting, and seven optional Gemini assistants.

The fictional demo organization is Nexora Digital Systems Pvt. Ltd., a software development and AI company founded in 2021 in Bengaluru, Karnataka, India. It spans Engineering, Product and Project Management, Quality Assurance, UI/UX Design, and Cloud and DevOps.

## Run locally

Use Node.js 22 or later and PostgreSQL. Copy `.env.example` to `.env` and set `DATABASE_URL` and a randomly generated secret of 32 or more characters. Then run:

```sh
npm ci
npm run build
npm start
```

Open [localhost:5000](http://localhost:5000). Startup applies SQL migrations and seeds the fictional organization when `DEMO_MODE=true`. The seed contains 30 employees, six projects, 96 tasks, 18 sprints, 24 bugs and 18 documents. Other seeded employees use randomized credentials.

| Public demo role | Email |
| --- | --- |
| Administrator | admin@nexora.example |
| Project Lead | lead@nexora.example |
| Developer | developer@nexora.example |

The public demo password is `NexusDemo@2026`. The login page also offers one-click access when demo mode is enabled. For a standalone organization use `DEMO_MODE=false` with first-run administrator credentials. For live AI, configure a Gemini API key and compatible Flash model on the server.

## Project guides

- [Local setup](docs/LOCAL_SETUP.md), [client demo](docs/CLIENT_DEMO_GUIDE.md) and [test report](docs/TEST_REPORT.md)
- [Architecture](docs/ARCHITECTURE.md), [project explanation](docs/PROJECT_EXPLANATION.md), [database](docs/DATABASE_SCHEMA.md) and [REST API](docs/API_DOCUMENTATION.md)
- [Gemini integration](docs/AI_AGENT_GUIDE.md), [interview guide](docs/INTERVIEW_GUIDE.md), [GitHub guide](docs/GITHUB_GUIDE.md) and [deployment guide](docs/DEPLOYMENT_GUIDE.md)
