# Gym backend API

REST API for the gym mobile app: Express 5, MySQL (Drizzle ORM) and TypeScript.

## Run locally

```bash
npm install
cp .env.example .env    # then fill in the database and JWT_SECRET
npm run db:migrate
npm run dev             # http://localhost:4000, health check at /health
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with reload on change |
| `npm test` | Unit tests; integration tests too when `INTEGRATION=1` and a test database is set |
| `npm run typecheck` | Type-check without building |
| `npm run build` | Compile to `dist/` |
| `npm run db:generate` / `db:migrate` | Create / apply database migrations |
| `npm run db:seed -- you@example.com` | Development only: catalog plus demo history for one account |

## Configuration

All settings are environment variables; see `.env.example`. On the live server:

| Variable | Live value | Why |
| --- | --- | --- |
| `NODE_ENV` | `production` | Hides development-only responses and stack traces |
| `RUN_MIGRATIONS` | `true` | Applies new database migrations on start |
| `SEED_CATALOG` | `true` | Keeps the gym-wide exercises and workouts up to date |
| `UPLOADS_DIR` | outside the app folder | Profile photos survive redeploys |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Hostinger mailbox | Sends the 4-digit sign-up and password-reset codes |
| `AUTO_VERIFY_EMAIL` | off | Only for testing without email: new accounts start verified |

## Deployment

`.github/workflows/ci.yml` runs on every push and pull request:

1. **test**: typecheck, unit tests, integration tests against a MySQL service, production build.
2. **deploy** (pushes to `main` only, after `test` passes): starts the Hostinger build of the
   pushed branch for `api.pdfgold.com`, waits for it to finish and checks `/health` on the live API.

The deploy job needs the repository secret `HOSTINGER_API_TOKEN` (hPanel → Profile → API).
Hostinger's own push-to-deploy is switched off, so only tested commits reach the live server.
