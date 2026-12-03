-- Advisor hardening checks: one policy per action, helpers out of the
-- RPC-exposed public schema, and no anon access to private.

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count
    FROM (
      SELECT 1 FROM pg_policies p, unnest(p.roles) AS r
       WHERE p.schemaname = 'public'
       GROUP BY p.tablename, r, p.cmd
      HAVING count(*) > 1
    ) duplicates;
  IF v_count <> 0 THEN
    RAISE EXCEPTION '% actions have multiple permissive policies', v_count;
  END IF;

  SELECT count(*) INTO v_count
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname IN (
       'is_super_admin', 'member_role', 'is_member',
       'can_access_building', 'can_access_tenancy',
       'write_audit_log', 'set_updated_at'
     );
  IF v_count <> 0 THEN
    RAISE EXCEPTION '% helper functions remain RPC-exposed in public', v_count;
  END IF;

  IF has_schema_privilege('anon', 'private', 'USAGE') THEN
    RAISE EXCEPTION 'anon has USAGE on private schema';
  END IF;

  SELECT count(*) INTO v_count
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'private'
     AND p.proname IN (
       'is_super_admin', 'member_role', 'is_member',
       'can_access_building', 'can_access_tenancy',
       'write_audit_log', 'set_updated_at'
     );
  IF v_count <> 7 THEN
    RAISE EXCEPTION 'expected 7 private helpers, found %', v_count;
  END IF;
END $$;
