# Interview guide

**What does the project solve?** An engineering team can plan delivery, coordinate sprint work and see risks in one place. A developer can update work without gaining access to employee administration.

**How do frontend and backend communicate?** React calls JSON endpoints. Express serves both the app and API from the same origin in production.

**What happens during sign-in?** Express checks the bcrypt hash, creates a session, and signs a JWT. The browser stores it in an HTTP-only cookie. Each authenticated request checks the session, user role and active employee state.

**Where is authorization enforced?** Middleware checks identity, and the route layer limits data by role and project membership. Developer task access requires assignment. Project leads only see projects they lead.

**How do analytics work?** PostgreSQL records provide task completion, milestone weights, sprint points, bugs and estimates. React plots the results. Gemini drafts explanations and suggestions from scoped context.

**Why transactions?** A document edit and its version history must succeed together. The same principle applies to record updates that emit logs, notifications or generated imports.

**What is an example of verified behavior?** A project lead can move a task to Testing in the browser and reload with the task still in Testing. A developer cannot approve the task as Done.
