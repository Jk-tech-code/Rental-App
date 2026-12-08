-- Rent-only monthly summary. Filters charges to type='rent' and matches payments
-- to the same period. Does NOT include water, late_fees, deposits, etc.

CREATE VIEW public.rent_month_summary WITH (security_invoker = true) AS
WITH expected AS (
  SELECT t.landlord_id,
         u.building_id,
         c.period,
         sum(c.amount)::integer AS expected_amount
    FROM public.charges c
    JOIN public.tenancies t ON t.id = c.tenancy_id
    JOIN public.units u ON u.id = t.unit_id
   WHERE c.type = 'rent'
   GROUP BY t.landlord_id, u.building_id, c.period
),
collected AS (
  SELECT t.landlord_id,
         u.building_id,
         date_trunc('month', p.paid_on)::date AS period,
         sum(p.amount)::integer AS collected_amount
    FROM public.payments p
    JOIN public.tenancies t ON t.id = p.tenancy_id
    JOIN public.units u ON u.id = t.unit_id
   WHERE p.voided_at IS NULL
     -- Only count payments made in the same month as the rent charge period
     -- This assumes paid_on is within the same month as the rent period
     AND EXISTS (
       SELECT 1 FROM public.charges c
       WHERE c.tenancy_id = t.id
         AND c.type = 'rent'
         AND c.period = date_trunc('month', p.paid_on)::date
     )
   GROUP BY t.landlord_id, u.building_id, date_trunc('month', p.paid_on)::date
)
SELECT coalesce(e.landlord_id, c.landlord_id) AS landlord_id,
       coalesce(e.building_id, c.building_id) AS building_id,
       coalesce(e.period, c.period) AS period,
       coalesce(e.expected_amount, 0) AS expected,
       coalesce(c.collected_amount, 0) AS collected,
       (coalesce(e.expected_amount, 0) - coalesce(c.collected_amount, 0)) AS arrears
  FROM expected e
  FULL JOIN collected c
    USING (landlord_id, building_id, period);

