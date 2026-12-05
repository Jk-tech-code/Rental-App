# Performance checks (Phase 10)

Run these on a **staging** database after loading `supabase/scale-seed.sql` (100 landlords × 30 units × 12 months). Never run the scale seed on production.

```sql
-- Dashboard summary (building_month_summary)
EXPLAIN ANALYZE
SELECT sum(expected), sum(collected), sum(arrears)
FROM public.building_month_summary
WHERE landlord_id = '00000000-0000-0000-0000-000000000001'
  AND period = '2026-12-01';

-- Arrears list (tenancy_balances)
EXPLAIN ANALYZE
SELECT tenancy_id, balance
FROM public.tenancy_balances
WHERE landlord_id = '00000000-0000-0000-0000-000000000001'
  AND balance > 0
ORDER BY balance DESC;

-- Monthly statement source (charges + payments for one building/period)
EXPLAIN ANALYZE
SELECT t.id, c.amount, p.amount
FROM public.tenancies t
JOIN public.units u ON u.id = t.unit_id
JOIN public.charges c ON c.tenancy_id = t.id AND c.period = '2026-12-01'
LEFT JOIN public.payments p ON p.tenancy_id = t.id AND p.voided_at IS NULL
WHERE u.building_id = (SELECT id FROM public.buildings LIMIT 1);
```

## Scaling rules (docs/PLAN.md §2.1)

- `landlord_id` is indexed on every business table.
- RLS helpers are `STABLE` and call `(select auth.uid())` once per query.
- Monthly charge generation and late fees are set-based SQL, not per-row function calls.
- Statements are generated one building and period per request.
- `audit_log` is indexed by `(landlord_id, at)`; archive rows older than two years.

Record the `Execution Time` from each `EXPLAIN ANALYZE` here after running on staging. Target: sub-second for the dashboard and arrears list at 100 landlords.

| Query             | Execution time | Date |
| ----------------- | -------------- | ---- |
| Dashboard summary | —              | —    |
| Arrears list      | —              | —    |
| Statement source  | —              | —    |
