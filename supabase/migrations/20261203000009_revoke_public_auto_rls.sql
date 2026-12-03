-- Supabase's event-trigger helper inherits EXECUTE from PUBLIC, so revoking
-- from anon/authenticated alone is not enough to stop RPC calls.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'rls_auto_enable'
  ) THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
  END IF;
END $$;
