# RentLedger (working name)

A mobile-first rental management PWA for Kenyan landlords and caretakers. Landlords see who has paid, who owes, and get clean monthly statements; caretakers record payments but cannot edit them.

The authoritative plan is [docs/PLAN.md](docs/PLAN.md). Project rules are in [AGENTS.md](AGENTS.md). Work is delivered phase by phase; stop after each phase and wait for "continue".

## Status

- [x] Phase 0 — project setup
- [ ] Phase 1 — database schema, RLS, views and functions
- [x] Phase 2 — auth and roles
- [ ] Phase 3 — buildings, units, tenants, tenancies
- [ ] Phase 4 — charges and payments
- [x] Phase 5 — dashboard and units list
- [ ] Phase 6 — fees, water and Sentry
- [ ] Phase 7 — statements and documents
- [ ] Phase 8 — M-Pesa statement import
- [ ] Phase 9 — hardening
- [ ] Phase 10 — bulk import
- [ ] Phase 11 — SMS reminders

The app name is a working name. Decision 1 in the plan is still open: choose a name not tied to one town and check the `.co.ke` domain before committing.

## Requirements

- Node 22+ and npm 10+
- Supabase CLI (for local database work from Phase 1)

## Getting started

```bash
npm ci
cp .env.example .env.local
# Fill in the Supabase URL and keys in .env.local
npm run dev
```

Open http://localhost:3000.

For local Supabase (needs Docker):

```bash
supabase start
supabase db reset
```

Docker is not available in every environment. `npm run test:db` starts a real local Postgres via `embedded-postgres`, applies every migration and the seed, and runs the SQL/RLS tests in `supabase/tests/`. `npm run db:types` regenerates `src/types/database.ts` from that same schema.

## Scripts

| Command                | What it does                             |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Start the development server             |
| `npm run build`        | Production build                         |
| `npm start`            | Serve the production build               |
| `npm run typecheck`    | TypeScript strict check                  |
| `npm run lint`         | ESLint                                   |
| `npm test`             | Vitest unit tests (run once)             |
| `npm run test:db`      | Apply migrations/seed, run SQL/RLS tests |
| `npm run db:types`     | Regenerate `src/types/database.ts`       |
| `npm run test:watch`   | Vitest in watch mode                     |
| `npm run format`       | Prettier write                           |
| `npm run format:check` | Prettier check                           |

## Stack

Next.js App Router, React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui (Radix), lucide-react, Zod, React Hook Form, Supabase (Postgres, Auth, Storage), Vitest, Playwright, Vercel.

## Security and data rules

- Money is integer KES; never floats (`src/lib/money.ts`).
- Every business table has `landlord_id` and RLS in Phase 1.
- Payments are immutable: void-with-reason only, via a security-definer function.
- No secrets in client code; `.env*` is ignored except `.env.example`.
- Security headers are set in `next.config.ts`.
- Never build lock-outs, utility disconnection or distress features.
