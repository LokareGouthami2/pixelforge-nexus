# Local setup

1. Install Node.js 22+ and PostgreSQL. Create a database and a database user with permission to create tables and indexes within it.
2. Run `npm ci`. Copy `.env.example` to `.env` and set `DATABASE_URL`. Generate the signing secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
3. For a single-process run, use `npm run build` and `npm start`, then visit port 5000 or the configured port. Express serves the React build, assets and API.
4. For hot reload, run `npm run dev` and `npm run dev:client` in separate terminals. Open port 5173. Vite proxies API calls to port 5000.
5. Use the public demo account buttons when `DEMO_MODE=true`. For an empty organization, set `DEMO_MODE=false` and provide `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (minimum 16 characters) on first startup. Remove the bootstrap variables after provisioning.

To restore fictional data in a dedicated demo database, stop the server, confirm the database connection points to the intended demo database, and run `npm run demo:reset -- --confirm-fresh-demo`. The reset restores seeded data and deletes changes, active sessions and AI history in that database.

Run integration tests with `TEST_DATABASE_URL` pointing to a disposable PostgreSQL database and execute `npm test`. For browser smoke tests, start a writable demo, run `npx playwright install chromium` or provide `CHROMIUM_PATH`, then run `TEST_BASE_URL=http://localhost:5000 npm run test:browser`.
