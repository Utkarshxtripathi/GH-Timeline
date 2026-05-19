# GH-Timeline

GitHub repository activity monitoring with email notifications. Track public repos, filter event types, and receive instant alerts or daily digests.

## Features

- Clerk authentication and user profiles
- Public repository tracking with GitHub validation
- Event filters for commits, pull requests, issues, and releases
- Scheduled repository polling (every 15 minutes)
- Duplicate event detection
- Instant and daily digest emails via Resend
- Dashboard for activity, notifications, and settings

## Tech Stack

| Layer | Tools |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, Framer Motion, React Query, Zustand |
| Backend | NestJS, Prisma, PostgreSQL, Redis, BullMQ, Inngest |
| Services | Clerk, Resend, Sentry |
| Hosting | Vercel (web), Railway (API, database, Redis) |

## Prerequisites

- Node.js 22+
- pnpm 10+
- Docker (PostgreSQL and Redis)
- API keys for Clerk, GitHub, Resend, and Inngest

## Quick Start

```bash
# Install dependencies
pnpm install

# Configure environment
cp .env.example .env
cp .env.example apps/api/.env
# Edit both files with your credentials

# Start PostgreSQL and Redis
docker compose up -d

# Migrate and seed the database
cd apps/api
pnpm exec prisma migrate deploy
pnpm db:seed
cd ../..

# Run web + API
pnpm dev
```

| Service | URL |
| --- | --- |
| Web app | http://127.0.0.1:5173 |
| API health | http://127.0.0.1:4000/health |
| Inngest endpoint | http://127.0.0.1:4000/api/inngest |

## Environment Variables

See `.env.example` for the full list. Required values include:

- `DATABASE_URL`, `REDIS_URL`
- `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `VITE_CLERK_PUBLISHABLE_KEY`
- `GITHUB_TOKEN`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`
- `VITE_API_URL`, `CORS_ORIGINS`, `WEB_APP_URL`, `API_BASE_URL`

## Scripts

```bash
pnpm dev          # Start web and API in development
pnpm build        # Build all workspace packages
pnpm test         # Run unit tests
pnpm lint         # Lint all packages
pnpm format:check # Check formatting
```

### Database (API)

```bash
cd apps/api
pnpm exec prisma migrate dev    # Development migrations
pnpm exec prisma migrate deploy # Production migrations
pnpm exec prisma generate       # Regenerate Prisma client
pnpm db:seed                    # Seed sample data
```

### E2E tests (Web)

```bash
cd apps/web
pnpm test:e2e
```

## Deployment

**API (Railway)** — Use `railway.toml`. Provision PostgreSQL and Redis, set environment variables, deploy, then run `prisma migrate deploy`.

**Web (Vercel)** — Use `vercel.json`. Set `VITE_API_URL`, `VITE_CLERK_PUBLISHABLE_KEY`, and optional `VITE_SENTRY_DSN`.

After deploy, configure Clerk redirect URLs, Resend sender domain, and Inngest function sync against `/api/inngest`.

## Troubleshooting

| Issue | What to check |
| --- | --- |
| GitHub rate limits | Token limits; validation is cached for 5 minutes |
| Email failures | `RESEND_API_KEY`, verified sender, `NotificationLog` status |
| Scheduled jobs | Redis connectivity, Inngest keys, `/api/inngest` reachability |

## Project Structure

```
apps/
  api/     # NestJS backend
  web/     # React frontend
packages/
  shared/  # Shared types and Zod schemas
```

## License

MIT — see [LICENSE](LICENSE).
