# Deployment guide

Create a free-tier Neon database in an authorized account and obtain its TLS connection string. Prefer the pooled connection string for the web service. The database role must be able to create and migrate the schema.

In Render, connect the GitHub repository and create a Blueprint using `render.yaml`. It declares one free Node web service. The build runs `npm ci --include=dev` and `npm run build`. The start command runs migrations and launches Express on Render’s port. Supply `DATABASE_URL` in the Render environment and allow the generated `JWT_SECRET`. Configure Gemini variables privately if using a writable private workspace.

The Blueprint defaults to `DEMO_MODE=true` and `DEMO_READ_ONLY=true`. The seeded public accounts share fictional data and can read authorized records. Writes to operational routes and AI generation are blocked in public demo mode. Personal preferences and inbox read state can still be changed on the shared accounts.

For a private organization, use a separate empty database, disable both demo settings, and configure first-run bootstrap admin credentials. Remove the bootstrap environment variables after the first user is created. Production cookies require HTTPS.

After deploying, check `/api/health`, sign in, and refresh a protected page directly to check routing. Availability and free-tier limits depend on the providers.
