-- Schedule the monthly ledger jobs where pg_cron is available (Supabase).
-- Skipped on local test clusters that do not ship the extension.
-- format() with %L keeps all job values safely quoted.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    EXECUTE 'CREATE EXTENSION IF NOT EXISTS pg_cron';

    IF NOT EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'generate-monthly-rent-charges'
    ) THEN
      EXECUTE format(
        'SELECT cron.schedule(%L, %L, %L)',
        'generate-monthly-rent-charges',
        '0 3 1 * *',
        'SELECT public.generate_monthly_charges(date_trunc(''month'', now())::date)'
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'apply-late-fees'
    ) THEN
      EXECUTE format(
        'SELECT cron.schedule(%L, %L, %L)',
        'apply-late-fees',
        '0 4 * * *',
        'SELECT public.apply_late_fees(now()::date)'
      );
    END IF;
  END IF;
END $$;
