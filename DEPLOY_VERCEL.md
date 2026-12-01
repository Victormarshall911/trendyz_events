# Deploying TRENDYZ EVENTS N KITCHEN to Vercel

## 1. Preview Without DB vs Production Database Setup
- **UI Preview / Showcase (no DB required):** If no PostgreSQL database is attached yet on Vercel, `/`, `/menu`, `/about`, `/legal/*`, dish customization, and cart drawer still render the full seeded catalog automatically so clients can review the complete experience.
- **Full Ordering & Admin Persistence (PostgreSQL Required):** Vercel Functions run on a read-only, ephemeral filesystem, so local SQLite (`file:./dev.db`) cannot persist in Vercel deployments. To enable live order persistence:

1. In your Vercel Project, attach a hosted PostgreSQL database (for example **Neon**, **Prisma Postgres**, **Supabase**, or Vercel Postgres Storage) so `DATABASE_URL` (or `POSTGRES_PRISMA_URL`) is set to a `postgres://` / `postgresql://` connection string.
2. During Vercel builds (`vercel.json` -> `npm run vercel-build`), [`scripts/db-prepare.mjs`](scripts/db-prepare.mjs) automatically:
   - Detects `postgres://` / `postgresql://` and selects [`prisma/schema.postgres.prisma`](prisma/schema.postgres.prisma).
   - Generates `@prisma/client` for PostgreSQL.
   - Runs `prisma db push --skip-generate`.
   - Runs the idempotent seed script [`prisma/seed.ts`](prisma/seed.ts) (`update: {}` preserves any later admin changes; set `SEED_ON_BUILD=false` to skip).

Local development continues using `prisma/schema.prisma` (`sqlite`) with zero edits required.

## 2. Environment Variables
Set the following in **Vercel Project Settings -> Environment Variables**:

- **Required**
  - `DATABASE_URL` — PostgreSQL connection string (`postgresql://...?sslmode=require`)
- **Recommended**
  - `CRON_SECRET` — Random secret string to authorize `/api/cron/expire-orders` (triggered daily by `vercel.json`)
  - `NEXT_PUBLIC_SITE_URL` — Custom domain once attached (e.g. `https://trendyzevents.es`). Optional: defaults automatically to `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`.
- **Preview vs Production Payments**
  - **Preview (`VERCEL_ENV=preview`)**: Set `PAYMENT_PROVIDER="mock"` and `ALLOW_MOCK_PAYMENTS="true"` to test end-to-end checkout and confirmation flows on preview URLs.
  - **Production (`VERCEL_ENV=production`)**: Simulated mock payments are blocked automatically (`POST /api/orders` returns `503` until live **Redsys** / **Stripe** credentials are wired in Phase 5).
- **Admin & Email (Phase 4 & 5)**
  - `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`
  - `RESEND_API_KEY`, `EMAIL_FROM`, `RESTAURANT_ORDER_EMAIL`
  - `REDSYS_*` / `STRIPE_*`

## 3. Health & Verification After Deploy
- `GET /api/health` should return `{"ok":true}` with HTTP `200` (confirms PostgreSQL connectivity).
- Check `/`, `/menu`, `/about`, and `/legal/*`.

