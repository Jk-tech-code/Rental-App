# Deployment notes

## Required environment variables

Server-only (never commit real values):

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `AFRICASTALKING_USERNAME`, `AFRICASTALKING_API_KEY`, `AFRICASTALKING_SENDER_ID`
- `AFRICASTALKING_ENV` (`sandbox` or `production`)
- `CRON_SECRET` — bearer token for the reminder cron endpoint

Browser-safe (optional):

- `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_APP_URL`

## Supabase

- Migrations are applied with `supabase db push --remote` (project is linked).
- `npm run test:db` runs the SQL/RLS suite against a local embedded Postgres.
- `supabase/scale-seed.sql` is **staging only** — never run on production.
- Enable **Auth → Providers → Email → Leaked password protection** in the Supabase
  Dashboard (Pro plan). It cannot be set through migrations or the MCP tools.
  Also enable "Confirm email" and keep the existing RLS policies.

## Vercel

- Set the env vars above in the Vercel project settings.
- `npm run build` and `npm run typecheck` run in CI on every PR.
- The Supabase Preview check verifies local migrations match remote history.
- Sentry source maps upload during `npm run build` when `SENTRY_AUTH_TOKEN` is
  set. Add the token as a **GitHub repository secret** (`SENTRY_AUTH_TOKEN`)
  and as a Vercel build-time env var; without it the build succeeds but no maps
  are uploaded.

## SMS reminders

Schedule a POST to `https://<your-domain>/api/cron/sms-reminders` daily with:

```
Authorization: Bearer $CRON_SECRET
```

The endpoint is idempotent per day: it selects active tenancies inside each
landlord's reminder window, skips opted-out tenants and paid balances, spends
one credit per SMS, and refunds the credit if Africa's Talking rejects the send.
No tenant names or phone numbers are written to application logs.
