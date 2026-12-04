-- Supabase's default privileges grant EXECUTE to anon/authenticated on new
-- functions and tables. Our app only uses the authenticated role, so remove
-- anon access and stop granting it to future objects. Views are read-only.

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM anon;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM anon;
REVOKE ALL ON FUNCTION public.member_role(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.is_member(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.can_access_building(uuid, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.can_access_tenancy(uuid, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.write_audit_log() FROM anon;
REVOKE ALL ON FUNCTION public.void_payment(uuid, text) FROM anon;
REVOKE ALL ON FUNCTION public.generate_monthly_charges(date, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.apply_late_fees(date, uuid) FROM anon;

REVOKE INSERT, UPDATE, DELETE ON public.tenancy_balances, public.building_month_summary
  FROM authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;
