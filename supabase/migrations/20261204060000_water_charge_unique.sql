-- One water charge per tenancy per period, so posting a bill twice cannot
-- duplicate ledger entries. The action also skips already-posted tenancies.
CREATE UNIQUE INDEX IF NOT EXISTS idx_charges_water_unique
  ON public.charges (tenancy_id, period) WHERE type = 'water';
