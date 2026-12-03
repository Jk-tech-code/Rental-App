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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
