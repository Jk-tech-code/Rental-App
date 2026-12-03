# Kitengela Rentals: Strategic Plan, Architecture, Stack and OpenCode Master Prompt

> Working name: **Kitengela Rentals** (rename freely). Owner: JK Tech Code.
> Goal: a paid pilot with the first landlord (24 units across Kitengela and Rongai) within 4 weeks, then 2-3 more landlords by the end of the month.
> Updated 3 December 2026 with market research (Part 5) and filled decisions (Appendix).

---

## Part 1: Strategic Plan

### 1.1 Problem
Landlords and caretakers in Kitengela, Athi River and Ongata Rongai track rent in notebooks, M-Pesa messages and WhatsApp. Result: unclear arrears, disputes about who paid, no monthly statements, and weak control over what caretakers record.

### 1.2 Target customer
- **Primary:** landlords with roughly 10-60 units who use caretakers.
- **Secondary users:** caretakers (record payments, view units). Tenants are not users in the MVP.

### 1.3 Value proposition
"See who has paid, who owes, and get a clean monthly statement for every building, with caretakers who can record payments but never edit them."

### 1.4 Scope (from landlord interview, competitor review and market research)

Each MVP item is tagged with the week it ships. Nothing is built before its week unless the pilot landlord is blocked without it.

| Release | Features |
|---|---|
| **MVP, week 1** | Auth and roles (landlord, caretaker, super admin), buildings, units, tenants, tenancies, monthly rent charges, record payments (M-Pesa, cash, bank), arrears list, dashboard |
| **MVP, week 2 (pilot live)** | Pilot data loaded, caretaker trained, usability fixes, void payment with reason, audit log |
| **MVP, week 3** | Monthly PDF statement, late fees, service charges, water billing (equal split, per occupied unit or flat charge), MRI monthly summary, Sentry |
| **MVP, week 4** | M-Pesa statement upload and matching, deposits, tenancy documents (upload), onboarding of 2-3 more landlords |
| **Month 2** | SMS reminders (competitors include them, so landlords will ask), CSV/Excel import of units and tenants, hardening, scaling checks with fake data for 100 landlords |
| **Later** | Simple expense log (septic, repairs, water), move-in/out checklists, rent increase workflow, tenant portal, maintenance requests |
| **v2** | WhatsApp reminders, vacant-unit public page, Safaricom Daraja direct integration, Paystack for cards, KRA eRITS integration |

**Non-goals for the first month:** Daraja integration, card payments, tenant logins, SMS/WhatsApp reminders, native mobile apps, accounting-grade bookkeeping.

**Reminders:** if the pilot landlord says arrears are not being chased after the first full month, move SMS reminders forward and build one provider with one template before anything else.

### 1.5 Business model (to be tested, not fixed)
- Setup fee per landlord: KES 3,000 for up to 30 units, covering your data entry (my call, see Appendix).
- Monthly fee: KES 50 per unit, minimum KES 1,000 (KES 1,200 for the 24-unit pilot). This sits in the middle of competitor pricing (Part 5).
- Month-long parallel-run pilot with the first landlord, paid setup fee up front.
- Positioning: competitors sell cheaper, self-service software with M-Pesa collection and tenant portals. This product sells setup done for the landlord, record-only caretakers with an audit trail, clean owner statements and local support.

### 1.6 Go-to-market
1. Convert the interviewed landlord into a paid pilot.
2. Run the pilot in parallel with their notebook for one month; compare numbers.
3. Ask for 2-3 landlord introductions. Demo with real (anonymised) data.
4. Onboard new landlords yourself: you enter units and tenants, they pay setup before data entry.

### 1.7 4-week delivery plan
| Week | Outcome | Prompt phases |
|---|---|---|
| 1 | Core build: auth and roles, buildings/units/tenants, tenancies, rent charges, record payment, arrears list, dashboard | 0 to 5 |
| 2 | Pilot live: data loaded for 24 units, caretaker trained, setup fee collected, void payment and audit log working; fix usability problems | fixes, plus 4 (void) |
| 3 | Sentry on, monthly statement PDF, MRI summary, late fees, service charges, water billing; first statement sent; referrals requested | 6, 7 |
| 4 | M-Pesa statement upload, deposits, tenancy documents; onboard 2-3 more landlords, collect setup fees | 8 |
| Month 2 | Hardening (PWA, e2e tests, accessibility), CSV import, SMS reminders, scaling checks | 9, 10, 11 |

Rule: if a feature is not needed to record rent, show arrears or print a statement, it waits for its week.

### 1.8 Success metrics
- First paid pilot signed by end of week 2.
- Landlord says the app's arrears match reality for the pilot month.
- 2+ additional paying landlords by end of month 1.
- Caretaker records payments without help after one training session.

### 1.9 Risks and mitigations
| Risk | Mitigation |
|---|---|
| Scope creep | Hold to MVP table above; log extras in a backlog |
| Caretaker data entry errors | Immutable payments, void-with-reason, audit log |
| Wrong money maths | Integer KES, a single ledger source of truth, unit tests on arrears logic |
| Data protection (Kenya Data Protection Act, 2019) | Collect minimum tenant data, private storage, RLS, consent and a privacy notice; register with the ODPC if required |
| Daraja onboarding delays | Manual and statement-upload flows first |
| Landlord does not trust a new tool | Parallel-run pilot, exportable data, simple statements |
| Cheaper, feature-rich competitors (Pangoni and others) | Sell setup service, caretaker controls and statements; try competitors yourself; revisit pricing after the pilot |
| MRI rate or rules change | Keep the rate as a setting; label the MRI summary a helper; confirm with KRA |
| Late fees or deposits challenged by tenants | Late fees only when the signed agreement has a clause; store the agreement; never support lock-outs or utility cuts |

---

## Part 2: Architectural Plan

### 2.1 Principles
1. **Multi-tenant from day one:** every business table has `landlord_id`; RLS enforces isolation.
2. **Ledger-based money:** rent and fees are *charges*; money received is *payments*; balance is derived, never typed.
3. **Immutable financial records:** payments are never edited or deleted; they are *voided* with reason by a landlord, and logged.
4. **Money = integer KES** (no decimals).
5. **Server-first:** business rules in Postgres (constraints, views, functions) and server actions; UI stays thin.
6. **Mobile-first PWA:** caretakers work on phones with unreliable data.
7. **Boring tech:** managed services, minimal moving parts.
8. **Built to hold 100+ landlords.** The data is small (about 3,000 units at 100 landlords), so the risks are slow RLS policies and heavy jobs, not storage. Rules:
   - Index `landlord_id` on every business table, plus composite indexes such as `charges(tenancy_id, period)` and `payments(tenancy_id)`.
   - RLS helper functions (`is_member`, `member_role`, `is_super_admin`) are marked `STABLE`, and call `auth.uid()` as `(select auth.uid())` so it is evaluated once per query, not once per row.
   - `generate_monthly_charges` and `apply_late_fees` are set-based SQL, never a loop that calls a function per tenancy.
   - PDF statements are generated one building and period per request. If "generate all" is ever added, it goes through a queue.
   - `audit_log` is indexed by `(landlord_id, at)`. Archive rows older than two years.

### 2.2 System diagram
```mermaid
flowchart LR
  U[Landlord / Caretaker phone PWA] --> N[Next.js on Vercel]
  N -->|Server Actions + Route Handlers| S[(Supabase Postgres)]
  N --> A[Supabase Auth]
  N --> ST[Supabase Storage - private buckets]
  S --> C[pg_cron: monthly charge generation]
  N --> E[Sentry]
  N -.v2.-> D[Safaricom Daraja]
  N -.v2.-> W[WhatsApp / SMS provider]
```

### 2.3 Roles and permissions
| Capability | super_admin (you) | landlord | caretaker |
|---|---|---|---|
| Manage landlords | yes | no | no |
| Manage buildings, units, tenants, tenancies | yes | yes | read only |
| Record a payment | yes | yes | yes (insert only) |
| Edit or delete a payment | no | no | no |
| Void a payment (with reason) | yes | yes | no |
| Add charges, late fees, water bills | yes | yes | no |
| View statements and arrears | yes | yes | assigned buildings only |
| View audit log | yes | yes | no |

Membership model: `landlord_members(landlord_id, user_id, role)`. Caretakers are optionally limited to buildings through `caretaker_buildings`.

### 2.4 Data model
All tables: `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` unless noted. All money columns are `integer` KES (>= 0, check constraints).

| Table | Key columns |
|---|---|
| `profiles` | `id` (= auth user id), `full_name`, `phone`, `is_super_admin` |
| `landlords` | `name`, `phone`, `email`, `status` |
| `landlord_members` | `landlord_id`, `user_id`, `role` (`landlord`/`caretaker`), unique (`landlord_id`,`user_id`) |
| `buildings` | `landlord_id`, `name`, `location`, `water_mode` (`none`/`shared_meter`/`individual`/`flat`) |
| `caretaker_buildings` | `landlord_id`, `user_id`, `building_id` |
| `units` | `landlord_id`, `building_id`, `label`, `unit_type`, `default_rent`, `status` (`vacant`/`occupied`) |
| `tenants` | `landlord_id`, `full_name`, `phone`, `alt_phone`, `notes` (avoid storing ID numbers unless needed) |
| `tenancies` | `landlord_id`, `unit_id`, `tenant_id`, `start_date`, `end_date`, `rent_amount`, `deposit_amount`, `due_day`, `late_fee_rule` (jsonb), `status` (`active`/`ended`) |
| `charges` | `landlord_id`, `tenancy_id`, `period` (first day of month), `type` (`rent`/`water`/`service`/`late_fee`/`deposit`/`other`), `amount`, `due_date`, `description`, unique (`tenancy_id`,`period`,`type`) for rent |
| `payments` | `landlord_id`, `tenancy_id`, `amount`, `method` (`mpesa`/`cash`/`bank`), `reference` (M-Pesa code, unique per landlord when present), `paid_on`, `recorded_by`, `voided_at`, `voided_by`, `void_reason` |
| `water_bills` | `landlord_id`, `building_id`, `period`, `total_amount`, `split_method` (`equal`/`per_occupied_unit`/`flat_per_unit`), generates `charges` |
| `documents` | `landlord_id`, `tenancy_id`, `type`, `storage_path`, `uploaded_by` |
| `statement_imports` | `landlord_id`, `file_path`, `status`, `uploaded_by` |
| `statement_import_rows` | `import_id`, `raw` (jsonb), `amount`, `reference`, `paid_on`, `matched_tenancy_id`, `status` (`pending`/`matched`/`ignored`/`posted`) |
| `audit_log` | `landlord_id`, `actor_id`, `action`, `entity`, `entity_id`, `before` jsonb, `after` jsonb, `at` |

**Derived (views/functions):**
- `tenancy_balances`: total charges minus total non-voided payments per tenancy.
- `building_month_summary`: expected, collected, arrears per building and period.
- `generate_monthly_charges(period)`: idempotent; creates rent charges for active tenancies (run by `pg_cron` on the 1st and callable manually).
- `apply_late_fees(date)`: idempotent; applies each tenancy's late-fee rule once per period. Tenancies without a `late_fee_rule` (no clause in the signed agreement) get no fee.
- `mri_monthly_summary`: per landlord and month, gross rent collected and tax at a configurable rate.

### 2.5 Security (Row Level Security)
- RLS **on** for every table. Helper SQL functions: `is_super_admin()`, `is_member(landlord_id)`, `member_role(landlord_id)`.
- Policies: select where `is_member(landlord_id)`; writes by role per the table above.
- `payments`: caretaker `insert` allowed; **no** update or delete policy for anyone. Voiding goes through a `void_payment(payment_id, reason)` function (security definer, landlord/super_admin only) that also writes the audit log.
- Triggers write `audit_log` for payments, charges, tenancies, and role changes.
- Storage: private buckets, path prefix `landlord_id/...`, storage policies mirror RLS. Signed URLs only.
- Never expose the Supabase service-role key to the browser; use it only in server-only code for admin tasks (e.g. creating users).
- Zod validation on every server action; rate-limit auth routes.

### 2.6 Application structure
```
/ (repo root)
├─ AGENTS.md                  # rules for OpenCode (see Part 4)
├─ docs/                      # this plan, ADRs, schema notes
├─ supabase/
│  ├─ migrations/             # SQL migrations (source of truth)
│  ├─ seed.sql
│  └─ tests/                  # pgTAP or SQL RLS tests
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login
│  │  ├─ (app)/dashboard
│  │  ├─ (app)/buildings/[id]
│  │  ├─ (app)/units
│  │  ├─ (app)/tenants
│  │  ├─ (app)/payments/new
│  │  ├─ (app)/reports/[buildingId]/[period]
│  │  └─ admin/               # super admin only
│  ├─ components/ui/          # shadcn/ui
│  ├─ features/               # payments, tenancies, units, statements, ...
│  │   └─ <feature>/{actions.ts, queries.ts, schemas.ts, components/}
│  ├─ lib/{supabase/, money.ts, dates.ts, auth.ts}
│  └─ types/database.ts       # generated by Supabase CLI
├─ tests/                     # Vitest unit tests, Playwright e2e
└─ public/manifest.webmanifest, icons
```

### 2.7 Key flows
1. **Onboarding (you):** create landlord, invite landlord and caretaker users, add buildings and units, add tenants and tenancies.
2. **Monthly cycle:** `generate_monthly_charges` runs on the 1st; late fees applied after the grace period; dashboard shows expected vs collected.
3. **Record payment (caretaker):** pick unit, amount, method, M-Pesa code, date; duplicate M-Pesa codes rejected; balance updates immediately.
4. **Void payment (landlord):** reason required; payment excluded from balances; audit logged.
5. **Statement upload:** upload M-Pesa statement CSV/PDF export; rows parsed, matched to tenancies by phone, amount or reference; landlord reviews and posts.
6. **Monthly statement:** server-rendered PDF per building/period, shareable on WhatsApp.
7. **Monthly MRI summary (landlord):** per landlord and month, gross rent collected, tax at the configured rate (7.5% at the time of writing, check KRA), and the filing deadline (the 20th of the following month). A helper for the landlord's own filing, not tax advice.

### 2.8 Money and dates rules
- `src/lib/money.ts`: format `KES 12,000`; never use floats.
- Time zone `Africa/Nairobi`; store dates as `date`, timestamps as `timestamptz`.
- Periods are the first day of the month.

### 2.9 Quality, observability and delivery
- **Tests:** Vitest for arrears, partial payments, late fees, water splitting, money formatting. SQL/RLS tests proving cross-landlord isolation and caretaker limits. Playwright for the 3 core flows (login, record payment, view arrears) after the pilot is running.
- **Sentry** for errors, added in Phase 6 (week 3), before the second landlord is onboarded.
- **CI:** GitHub Actions: typecheck, lint, Vitest on every PR.
- **Environments:** local (Supabase CLI), staging (Supabase project + Vercel preview), production.
- **Backups:** Supabase daily backups need a paid plan, so the Pro plan is required before the first paying landlord. Also export key tables weekly for the pilot landlord, and test a restore once.
- **Hosting plans:** Vercel Hobby is for non-commercial use. Move to Vercel Pro and Supabase Pro before charging anyone. Check current prices before setting your own.

---

## Part 3: Technology Stack

| Layer | Technology | Purpose in this app |
|---|---|---|
| Framework | Next.js (App Router) | Routing, server rendering, server actions |
| UI | React 19+ | Component interface |
| Language | TypeScript (strict) | Type safety end to end |
| Styling | Tailwind CSS 4 | Responsive, mobile-first design |
| Components | shadcn/ui | Accessible primitives (forms, tables, dialogs) |
| Icons | lucide-react | Consistent icons |
| Forms | React Hook Form (where useful) | Payment, tenant and tenancy forms |
| Validation | Zod | Shared client/server schemas |
| Backend | Supabase | Managed Postgres, Auth, Storage, cron |
| Database | Supabase PostgreSQL | Ledger, RLS, views, functions |
| Auth | Supabase Auth | Landlord, caretaker, super admin login |
| Storage | Supabase Storage (private) | M-Pesa statements, tenancy documents |
| DB types | Supabase CLI generated types | Typed queries |
| PDF | `@react-pdf/renderer` (server) | Monthly statements |
| PWA | Web manifest + service worker (Serwist or similar) | Installable, resilient on mobile |
| Monitoring | Sentry | Production errors |
| Tests | Vitest + Playwright | Unit/integration and E2E |
| CI/CD | GitHub Actions + Vercel | Checks and deployment |
| Hosting | Vercel | Next.js deployment |
| Version control | Git + GitHub | Source control |
| **Month 2** | Africa's Talking | SMS reminders |
| **Later (v2)** | Safaricom Daraja, Paystack, WhatsApp Business API, KRA eRITS | Direct M-Pesa, cards, WhatsApp reminders, tax filing |

---

## Part 4: OpenCode Setup and Master Prompt

### 4.1 Recommended workflow
1. Create the repo and save this file as `docs/PLAN.md`.
2. Create `AGENTS.md` at the repo root using section 4.2.
3. Paste the master prompt in section 4.3 as the first OpenCode message.
4. Run phase by phase. Review each phase (run the app, run tests) before saying "continue to the next phase".
5. Commit after each phase.

### 4.2 `AGENTS.md` (project rules for OpenCode)
```markdown
# Project rules: Kitengela Rentals

- Read docs/PLAN.md before any work. It is the source of truth.
- Stack: Next.js App Router, React 19, TypeScript strict, Tailwind 4, shadcn/ui, lucide-react, Zod, React Hook Form, Supabase (Postgres/Auth/Storage), Vitest, Playwright, Vercel.
- Money is integer KES. Never use floats. Use src/lib/money.ts.
- Every business table has landlord_id and RLS. Never bypass RLS in client code.
- Payments are immutable. No UPDATE/DELETE policies on payments. Voiding uses the void_payment function.
- RLS helper functions are `STABLE` and use `(select auth.uid())`. Index `landlord_id` on every business table. Business rules for monthly jobs are set-based SQL.
- Late fees apply only to tenancies with a `late_fee_rule` taken from the signed agreement. Never build lock-out, utility disconnection or distress features.
- Schema changes only via files in supabase/migrations. Never edit the database by hand.
- Validate all inputs with Zod in server actions. No secrets in client code. Never commit .env files.
- Mobile-first (390px). Touch targets >= 44px. Use real labels, buttons and inputs.
- Keep changes small. Do not add features outside the current phase.
- After each phase: run typecheck, lint and tests; summarise what changed and what is next.

## Role: Cyber Security Auditor
Act as a Cyber Security Auditor. Every time you write code, check for SQL Injection, XSS, and CSRF vulnerabilities. Prioritize secure coding standards over speed.
Stack-specific checks before finishing any change:
- SQL injection: no string-built SQL. Use the Supabase client or parameterised queries. In SQL functions avoid dynamic SQL; if unavoidable, use format() with %I and %L. Security-definer functions must set `search_path` explicitly.
- XSS: never use dangerouslySetInnerHTML with user data. Escape or sanitise anything rendered from user input (tenant names, notes, M-Pesa statement rows, PDF text). Set security headers (CSP, X-Content-Type-Options, Referrer-Policy) in next.config.
- CSRF: mutations only through Server Actions or POST route handlers. Never mutate on GET. Keep Next.js Server Action origin checks on, verify the Origin header in custom route handlers, and use SameSite cookies.
- Also check: authorization on every action (role and landlord_id), file upload type and size limits, secrets only in server env, no sensitive data in logs.
- If a task conflicts with a secure approach, choose the secure approach and explain the trade-off.

## Role: Senior Architect
You are a Senior Architect. Use clean code principles, SOLID design patterns, and prioritize modularity. Always suggest refactoring if the current code is too complex.
How this applies here:
- Keep modules small with one responsibility; colocate by feature (src/features/<feature>).
- Business rules live in pure, testable functions or database functions, not in UI components.
- Depend on abstractions at boundaries (e.g. a payments or notification interface) so Daraja and WhatsApp can be added later without rewrites.
- No duplicated logic. If a function, component or file grows too complex, say so and propose a refactor before adding more to it.
```

### 4.3 Master prompt (paste into OpenCode)
```text
ROLE
You are a senior full-stack engineer building "Kitengela Rentals", a rental/property management web app (mobile-first PWA) for landlords and caretakers in Kitengela, Kenya. You write production-quality, secure, tested code and work in small, reviewable phases.

CONTEXT
- Read docs/PLAN.md and AGENTS.md first. They define scope, architecture, data model, roles, RLS rules and stack. If anything conflicts, docs/PLAN.md wins; if unclear, ask me one short question before coding.
- Goal: a paid pilot within 4 weeks with a landlord who has 24 units. Prioritise the MVP only: auth and roles, buildings/units/tenants/tenancies, monthly rent charges, payments, arrears, dashboard, deposits, service charges, late fees, water billing (shared-meter equal split, per occupied unit, or flat charge per unit), tenancy documents, M-Pesa statement upload, monthly PDF statement, MRI monthly summary, audit log.
- Out of scope now: Daraja, card payments, tenant logins, WhatsApp reminders, native apps. SMS reminders come in Phase 11 (month 2).

STACK (do not substitute)
Next.js App Router, React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui, lucide-react, React Hook Form (only where useful), Zod, Supabase (Postgres, Auth, Storage, CLI-generated types), @react-pdf/renderer, Vitest, Playwright, Sentry (from Phase 6), Vercel, GitHub Actions.

NON-NEGOTIABLE RULES
1. Multi-tenant: every business table has landlord_id with RLS enabled. Roles: super_admin, landlord, caretaker, as in docs/PLAN.md section 2.3.
2. Payments are immutable. Caretakers can insert only. No update/delete policies on payments for anyone. Voiding is done through a security-definer function void_payment(payment_id, reason) restricted to landlord/super_admin, and it writes to audit_log.
3. Money is integer KES everywhere (DB and code). No floats.
4. Balances are derived from charges minus non-voided payments (views/functions). Never store a typed-in balance.
5. All schema changes are SQL files in supabase/migrations with RLS policies and constraints. Provide SQL tests proving a landlord cannot see another landlord's data and a caretaker cannot edit or delete payments.
6. Validate every server action input with Zod. Never expose the service-role key to the client. Never commit secrets.
7. Mobile-first at 390px width, touch targets >= 44px, accessible labels. Use Africa/Nairobi time zone.
8. Keep code small and typed. Colocate by feature under src/features/<feature>. No unused dependencies. No features outside the current phase.
9. SECURITY AUDITOR ROLE: Act as a Cyber Security Auditor. Every time you write code, check for SQL Injection, XSS, and CSRF vulnerabilities. Prioritize secure coding standards over speed. Concretely: no string-built SQL (use the Supabase client or parameterised queries; set search_path on security-definer functions); never use dangerouslySetInnerHTML with user data and escape all rendered user input; mutate only through Server Actions or POST handlers, never GET, and keep Origin checks and SameSite cookies; check authorization (role and landlord_id) in every action; restrict upload type and size; set CSP and other security headers. If speed and security conflict, choose security and explain.
10. SENIOR ARCHITECT ROLE: You are a Senior Architect. Use clean code principles, SOLID design patterns, and prioritize modularity. Always suggest refactoring if the current code is too complex. Keep business rules in pure testable functions or database functions, depend on abstractions at boundaries (payments, notifications), avoid duplication, and flag any file, function or component that is getting too complex before adding more to it.
11. LATE FEES AND TENANT RIGHTS: apply late fees only when a tenancy has a late_fee_rule (grace days, then a flat amount, once per period, no compounding). Never build features for lock-outs, utility disconnection or distress. Show water as its own line on every statement with the method named.
12. SCALE: index landlord_id on every business table, mark RLS helper functions STABLE and call auth.uid() as (select auth.uid()), keep monthly jobs set-based, and generate PDFs one building and period per request.

PHASES (stop after each phase, summarise, and wait for my "continue")
Phase 0: Project setup. Scaffold Next.js + TS strict + Tailwind 4 + shadcn/ui; ESLint/Prettier; Vitest; Supabase CLI config; env handling (.env.example); GitHub Actions (typecheck, lint, test); folder structure per docs/PLAN.md; README with run instructions.
Phase 1: Database. Migrations for all tables in docs/PLAN.md 2.4, constraints, indexes, helper functions (is_super_admin, is_member, member_role), RLS policies, audit triggers, tenancy_balances and building_month_summary views, generate_monthly_charges and apply_late_fees functions, void_payment function, seed data (sample landlord, 1 building, 6 units, tenants, charges, payments). Generate TypeScript types. Add SQL/RLS tests.
Phase 2: Auth and roles. Supabase Auth login, session handling in server components, role-aware layout and navigation, super-admin area to create landlords and invite landlord/caretaker users. Protect routes.
Phase 3: Buildings, units, tenants, tenancies. Mobile-first CRUD with Zod + server actions; start/end tenancy; vacant/occupied status updates.
Phase 4: Charges and payments. Monthly rent charge generation (manual button + pg_cron), record payment form (M-Pesa/cash/bank, duplicate M-Pesa code rejection), void payment flow, partial payments, arrears per tenancy. Unit tests for all balance logic.
Phase 5: Dashboard and units list. Build to this description. Home: a card with rent collected so far against rent expected for the month (amount and progress bar), a count of units paid, part-paid and owing, and an "Owing most" list showing tenant name, unit, days late and amount owed. Units list with filters (All/Paid/Unpaid/Partial/Vacant). Record payment screen. Bottom tab navigation (Home, Tenants, Payments, Reports). Do NOT build an unmatched-payment banner yet; that belongs to Phase 8.
Phase 6: Fees, water and Sentry. Start by adding Sentry (client and server, source maps, no personal data in events). Then deposits, service charges, late fees (rule per tenancy, only when the tenancy has a late_fee_rule from the signed agreement), and water billing with three methods: shared-meter equal split, per occupied unit, and a flat monthly charge per unit.
Phase 7: Statements and documents. Monthly PDF statement per building/period (server-rendered, shareable) with water as its own line and the method named. MRI monthly summary per landlord (gross rent collected, tax at a configurable rate, filing deadline the 20th of the next month), labelled as a helper and not tax advice. Tenancy document upload to private storage with signed URLs.
Phase 8: M-Pesa statement import. Upload CSV export, parse into statement_import_rows, auto-match by phone/reference/amount, review screen, post matched rows as payments.
Phase 9: Hardening. PWA (manifest, icons, installable, offline behaviour as decided in the pilot facts), Playwright e2e for login, record payment and view arrears, accessibility pass, performance pass including the scaling rules in section 2.1, deployment notes for Vercel and Supabase (staging and production).
Phase 10: Bulk import. Upload a CSV or Excel file of units and tenants, validate every row with Zod, show a preview with errors, and create units, tenants and tenancies in one transaction per file. Add a seed script that creates 100 fake landlords with about 30 units each and 12 months of charges and payments, and record query times for the dashboard, arrears list and statement.
Phase 11: SMS reminders (month 2). Add a notification interface with an Africa's Talking implementation. Reminders before the due date, on it and after it, with landlord-editable wording, per-tenant on/off, opt-out, an SMS credit balance per landlord and a send log. No tenant logins.

OUTPUT FORMAT FOR EACH PHASE
1. A short plan (files you will create or change).
2. The implementation.
3. Commands to run and verify (typecheck, lint, tests, how to see it working).
4. A summary: what is done, what is intentionally left, any risks or questions.
5. A short security review of the code you just wrote (SQL injection, XSS, CSRF, authorization) and any refactoring you recommend.
Do not start the next phase until I reply "continue".

START NOW with Phase 0.
```

---

## Part 5: Market Research Notes (checked 3 December 2026)

Figures come from listing sites, news articles, software directories and official pages. They vary by source, so treat them as indicative and re-check before relying on them.

### 5.1 Rents in the target area
| Area | Typical range (KES per month) |
|---|---|
| Kitengela single room | 4,000 to 6,000 in the cheaper estates |
| Kitengela bedsitter | 6,500 to 9,000 in the cheaper estates, up to about 15,000 elsewhere |
| Kitengela one-bedroom | 10,000 to 15,000 in the cheaper estates, higher in newer buildings |
| Syokimau and Mlolongo bedsitter | about 7,000 typical, 4,500 to 15,000 observed |
| Athi River | 6,000 to 13,000 for basic and standard units |

A 24-unit landlord is therefore collecting roughly KES 170,000 to 240,000 a month. At KES 1,200 to 1,500 a month, the software fee is about 0.5% to 0.9% of their rent.

### 5.2 Competitors already selling in Kenya
| Product | Published pricing | Notes |
|---|---|---|
| Pangoni | Free for 3 units. KES 1,500 a month for 30 units. KES 3,500 for 100 units. | M-Pesa collection, SMS and WhatsApp credits, tenant portal, 45-day free trial |
| RentFlow | KES 699 for 50 units. KES 1,200 for 100 units. | Records only, never holds funds. Looks early-stage. |
| Makazi | KES 3,500 for 20 units. | M-Pesa C2B, tenant portal, SMS. Looks early-stage. |
| iOSoft PMS | from about USD 0.29 per unit per month | Older, broader product |
| Strukchad | KES 3,000 a month for two users, per seat | Priced per user, not per unit |

Implication: this product cannot win on price or feature count against Pangoni's free and KES 1,500 plans, which already include SMS reminders and a tenant portal. It wins on setup done for the landlord, caretaker controls (record-only caretakers, voided payments with a reason, audit log), clean statements for owners, and local support. Try Pangoni's free tier before finalising pricing.

### 5.3 Tax: monthly rental income (MRI)
Residential landlords earning between KES 288,000 and 15 million a year pay MRI at 7.5% of gross rent, a final tax with no expense deductions, filed by the 20th of the following month. KRA launched eRITS in 2025 and has said it will use it to identify landlords who are not filing. A 24-unit landlord is well inside the band. One source mentions a Finance Bill 2026 proposal to raise the rate, so the rate is a setting, and the MRI summary is a helper, not tax advice. Confirm the current rate with KRA.

### 5.4 Water
Kitengela has long-running water shortages and many buildings have their own boreholes. Water bills and shortages are a common source of disputes between tenants, caretakers and landlords. Show water as its own statement line and name the method used.

### 5.5 Tenancy practice and legal cautions
- Terms live in the signed tenancy agreement. Tribunal rulings have refused penalties and deposit top-ups imposed without proper basis, and unsigned leases are not enforceable. Late fees therefore apply only when the agreement has a clause.
- Landlords in Kenya have used illegal self-help (sealing doors, cutting water or power), including a fatal dispute in Kitengela. The app must never support lock-outs or utility cuts.
- Residential disputes and commercial disputes go to different tribunals. This product is for residential rent. Get legal advice before building notices.

### 5.6 Data protection (ODPC)
Registration for micro and small entities (1 to 50 employees, turnover up to KSh 5 million) is KSh 4,000, renewal KSh 2,000, valid 24 months. Plan to register JK Tech Code as a data processor, with landlords as controllers. The small-business exemption needs both turnover under KSh 5 million and fewer than 10 employees, and certain categories must register regardless. Confirm the category on the ODPC portal. Registering as both controller and processor means two applications.

### 5.7 Other findings that shape the plan
- Septic tank emptying has been a large cost for Kitengela landlords (one quoted up to half of monthly rent in the past), so a simple expense log is a later feature.
- Competitors include SMS reminders even on cheap plans, so reminders move from v2 to month 2.

### 5.8 Sources
- Rents: thekenyatimes.com (affordable places outside Nairobi; current land prices and rent rates in Kitengela); jumuika.co.ke listings
- Competitors: getapp.com (Pangoni); rentflowke.onrender.com; makazi-marketing.vercel.app/pricing; slashdot.org (iOSoft); rfp.wiki (Strukchad)
- Tax: kra.go.ke MRI brochure 2026; kenyans.co.ke; techcabal.com; EY tax alert on eRITS; nashthuo.com
- Data protection: odpc.go.ke registration FAQ; safaricom.co.ke partner newsletter; businessradar.co.ke
- Tenancy and disputes: nation.africa; kenyalaw.org tribunal judgments (2025); standardmedia.co.ke
- Water and sewage: citizen.digital; nation.africa; the-star.co.ke; nairobinews.nation.africa

---
## Appendix: Decisions and pilot facts

"Researched" means a source is listed in Part 5. "My call" means judgement that needs your or the landlord's confirmation.

### Decisions

| # | Decision | Proposed answer | Basis |
|---|---|---|---|
| 1 | App name and domain | A name not tied to one town. Avoid names already used by competitors (Pangoni, RentFlow, Makazi, Kodisher, Strukchad). Check the .co.ke domain before committing. | My call |
| 2 | Setup fee | KES 3,000 for up to 30 units, including your data entry, paid before data entry | My call |
| 3 | Monthly price | KES 50 per unit, minimum KES 1,000 (KES 1,200 for 24 units) | Researched: middle of competitor pricing |
| 4 | Late-fee rule | Grace of 5 days, then a flat KES amount from the signed agreement. Only when the agreement has a clause. | My call, supported by tribunal rulings |
| 5 | Late fee once or repeated | Once per month per tenancy, no compounding | My call |
| 6 | Water | Equal split across occupied units for shared meters, plus a flat monthly charge per unit option for borehole buildings | My call, supported by Kitengela water findings |
| 7 | Caretakers limited to buildings | Yes, using `caretaker_buildings` | My call: pilot spans two towns |
| 8 | ODPC registration | Likely yes, as a data processor: KSh 4,000, renewal KSh 2,000 every 24 months. Confirm category on the ODPC portal. | Researched, one open point |

### Pilot facts (only the landlord knows these)

| Fact | Answer |
|---|---|
| Landlord name | [ASK] |
| Total units | 24 |
| Buildings in Kitengela, units each | [ASK] |
| Buildings in Ongata Rongai, units each | [ASK] |
| Rent due day of the month | [ASK] |
| Caretakers, and which buildings each handles | [ASK] |
| Caretaker phone type and data reliability | [ASK] |
| How rent is paid today (paybill, till, personal number, cash) | [ASK] |
| Does the landlord manage other owners' buildings | [ASK] |
| What the landlord wants to see first on opening the app | [ASK] |
| Rent per unit type, and which units have water included | [ASK] |
| Is the landlord's KRA monthly rental income filing up to date | [ASK] |
