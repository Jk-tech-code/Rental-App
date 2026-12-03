-- Security/performance hardening after applying the schema to Supabase.
-- Helpers move out of the RPC-exposed public schema, and each table gets at
-- most one permissive policy per action.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE FUNCTION private.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT coalesce(
    (SELECT p.is_super_admin FROM public.profiles p WHERE p.id = (SELECT auth.uid())),
    false
  )
$$;

CREATE FUNCTION private.member_role(p_landlord_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT CASE
    WHEN private.is_super_admin() THEN 'super_admin'
    ELSE (
      SELECT m.role::text FROM public.landlord_members m
      WHERE m.landlord_id = p_landlord_id AND m.user_id = (SELECT auth.uid())
    )
  END
$$;

CREATE FUNCTION private.is_member(p_landlord_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT private.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.landlord_members m
    WHERE m.landlord_id = p_landlord_id AND m.user_id = (SELECT auth.uid())
  )
$$;

CREATE FUNCTION private.can_access_building(p_landlord_id uuid, p_building_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT private.is_super_admin()
    OR private.member_role(p_landlord_id) = 'landlord'
    OR EXISTS (
      SELECT 1 FROM public.caretaker_buildings cb
      WHERE cb.landlord_id = p_landlord_id
        AND cb.user_id = (SELECT auth.uid())
        AND cb.building_id = p_building_id
    )
$$;

CREATE FUNCTION private.can_access_tenancy(p_landlord_id uuid, p_tenancy_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT private.is_super_admin()
    OR private.member_role(p_landlord_id) = 'landlord'
    OR EXISTS (
      SELECT 1
      FROM public.tenancies t
      JOIN public.units u ON u.id = t.unit_id
      JOIN public.caretaker_buildings cb
        ON cb.building_id = u.building_id AND cb.landlord_id = t.landlord_id
      WHERE t.id = p_tenancy_id
        AND t.landlord_id = p_landlord_id
        AND cb.user_id = (SELECT auth.uid())
    )
$$;

CREATE FUNCTION private.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE FUNCTION private.write_audit_log()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_landlord_id uuid;
  v_entity_id uuid;
  v_before jsonb;
  v_after jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_landlord_id := OLD.landlord_id;
    IF TG_TABLE_NAME = 'landlord_members' THEN
      v_entity_id := OLD.user_id;
    ELSE
      v_entity_id := OLD.id;
    END IF;
    v_before := to_jsonb(OLD);
    v_after := NULL;
  ELSE
    v_landlord_id := NEW.landlord_id;
    IF TG_TABLE_NAME = 'landlord_members' THEN
      v_entity_id := NEW.user_id;
    ELSE
      v_entity_id := NEW.id;
    END IF;
    IF TG_OP = 'INSERT' THEN
      v_before := NULL;
      v_after := to_jsonb(NEW);
    ELSE
      v_before := to_jsonb(OLD);
      v_after := to_jsonb(NEW);
    END IF;
  END IF;

  INSERT INTO public.audit_log (landlord_id, actor_id, action, entity, entity_id, before, after)
  VALUES (v_landlord_id, (SELECT auth.uid()), TG_OP, TG_TABLE_NAME, v_entity_id, v_before, v_after);

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;

REVOKE ALL ON FUNCTION private.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.member_role(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.can_access_building(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.can_access_tenancy(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.set_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.write_audit_log() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_super_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.member_role(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.can_access_building(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.can_access_tenancy(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.set_updated_at() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.write_audit_log() TO authenticated, service_role;

-- Business functions stay in public for RPC from server actions, but call the
-- private helpers. They still check role and landlord_id internally.
CREATE OR REPLACE FUNCTION public.void_payment(p_payment_id uuid, p_reason text)
RETURNS public.payments LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_payment public.payments;
BEGIN
  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
  IF private.member_role(v_payment.landlord_id) NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can void a payment';
  END IF;
  IF coalesce(btrim(p_reason), '') = '' THEN RAISE EXCEPTION 'A void reason is required'; END IF;
  IF v_payment.voided_at IS NOT NULL THEN RAISE EXCEPTION 'Payment is already voided'; END IF;

  UPDATE public.payments
     SET voided_at = now(), voided_by = (SELECT auth.uid()), void_reason = p_reason
   WHERE id = p_payment_id
  RETURNING * INTO v_payment;
  RETURN v_payment;
END $$;

CREATE OR REPLACE FUNCTION public.generate_monthly_charges(p_period date, p_landlord_id uuid DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_inserted integer;
BEGIN
  IF p_landlord_id IS NULL THEN
    IF NOT private.is_super_admin() THEN
      RAISE EXCEPTION 'Only a super admin can generate charges for all landlords';
    END IF;
  ELSIF private.member_role(p_landlord_id) NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can generate charges';
  END IF;

  WITH inserted AS (
    INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description)
    SELECT t.landlord_id, t.id, p_period, 'rent', t.rent_amount,
           p_period + (t.due_day - 1), 'Rent ' || to_char(p_period, 'YYYY-MM')
      FROM public.tenancies t
     WHERE t.status = 'active'
       AND t.start_date <= p_period
       AND (t.end_date IS NULL OR t.end_date >= p_period)
       AND (p_landlord_id IS NULL OR t.landlord_id = p_landlord_id)
    ON CONFLICT (tenancy_id, period) WHERE type = 'rent' DO NOTHING
    RETURNING 1
  )
  SELECT count(*) INTO v_inserted FROM inserted;
  RETURN v_inserted;
END $$;

CREATE OR REPLACE FUNCTION public.apply_late_fees(p_as_of date, p_landlord_id uuid DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_period date := date_trunc('month', p_as_of)::date;
  v_inserted integer;
BEGIN
  IF p_landlord_id IS NULL THEN
    IF NOT private.is_super_admin() THEN
      RAISE EXCEPTION 'Only a super admin can apply late fees for all landlords';
    END IF;
  ELSIF private.member_role(p_landlord_id) NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can apply late fees';
  END IF;

  WITH inserted AS (
    INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description)
    SELECT t.landlord_id, t.id, v_period, 'late_fee',
           (t.late_fee_rule ->> 'amount')::integer,
           v_period + (t.due_day - 1) + (t.late_fee_rule ->> 'grace_days')::integer,
           'Late fee ' || to_char(v_period, 'YYYY-MM')
      FROM public.tenancies t
     WHERE t.status = 'active'
       AND t.start_date <= v_period
       AND (t.end_date IS NULL OR t.end_date >= v_period)
       AND t.late_fee_rule IS NOT NULL
       AND coalesce(t.late_fee_rule ->> 'amount', '') ~ '^[0-9]+$'
       AND coalesce(t.late_fee_rule ->> 'grace_days', '') ~ '^[0-9]+$'
       AND p_as_of > v_period + (t.due_day - 1) + (t.late_fee_rule ->> 'grace_days')::integer
       AND (p_landlord_id IS NULL OR t.landlord_id = p_landlord_id)
    ON CONFLICT (tenancy_id, period) WHERE type = 'late_fee' DO NOTHING
    RETURNING 1
  )
  SELECT count(*) INTO v_inserted FROM inserted;
  RETURN v_inserted;
END $$;

-- Point every trigger at the private functions.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'landlords', 'landlord_members', 'buildings', 'caretaker_buildings',
    'units', 'tenants', 'tenancies', 'charges', 'payments', 'water_bills',
    'documents', 'statement_imports', 'statement_import_rows'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I_set_updated_at ON public.%I', t, t);
    EXECUTE format(
      'CREATE TRIGGER %I_set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION private.set_updated_at()', t, t
    );
  END LOOP;
END $$;

DROP TRIGGER IF EXISTS payments_audit ON public.payments;
DROP TRIGGER IF EXISTS charges_audit ON public.charges;
DROP TRIGGER IF EXISTS tenancies_audit ON public.tenancies;
DROP TRIGGER IF EXISTS landlord_members_audit ON public.landlord_members;

CREATE TRIGGER payments_audit AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION private.write_audit_log();
CREATE TRIGGER charges_audit AFTER INSERT OR UPDATE OR DELETE ON public.charges
  FOR EACH ROW EXECUTE FUNCTION private.write_audit_log();
CREATE TRIGGER tenancies_audit AFTER INSERT OR UPDATE OR DELETE ON public.tenancies
  FOR EACH ROW EXECUTE FUNCTION private.write_audit_log();
CREATE TRIGGER landlord_members_audit AFTER INSERT OR UPDATE OR DELETE ON public.landlord_members
  FOR EACH ROW EXECUTE FUNCTION private.write_audit_log();

-- One policy per role and action: no multiple permissive policies.
DO $$
DECLARE t text; p record;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'landlords', 'landlord_members', 'buildings', 'caretaker_buildings',
    'units', 'tenants', 'tenancies', 'charges', 'payments', 'water_bills',
    'documents', 'statement_imports', 'statement_import_rows', 'audit_log'
  ]
  LOOP
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
  END LOOP;
END $$;

CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR private.is_super_admin());
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (private.is_super_admin());
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated
  USING (private.is_super_admin()) WITH CHECK (private.is_super_admin());
CREATE POLICY profiles_delete ON public.profiles FOR DELETE TO authenticated
  USING (private.is_super_admin());

CREATE POLICY landlords_select ON public.landlords FOR SELECT TO authenticated
  USING (private.is_member(id));
CREATE POLICY landlords_insert ON public.landlords FOR INSERT TO authenticated
  WITH CHECK (private.is_super_admin());
CREATE POLICY landlords_update ON public.landlords FOR UPDATE TO authenticated
  USING (private.is_super_admin()) WITH CHECK (private.is_super_admin());
CREATE POLICY landlords_delete ON public.landlords FOR DELETE TO authenticated
  USING (private.is_super_admin());

CREATE POLICY landlord_members_select ON public.landlord_members FOR SELECT TO authenticated
  USING (private.is_member(landlord_id));
CREATE POLICY landlord_members_insert ON public.landlord_members FOR INSERT TO authenticated
  WITH CHECK (private.is_super_admin());
CREATE POLICY landlord_members_update ON public.landlord_members FOR UPDATE TO authenticated
  USING (private.is_super_admin()) WITH CHECK (private.is_super_admin());
CREATE POLICY landlord_members_delete ON public.landlord_members FOR DELETE TO authenticated
  USING (private.is_super_admin());

CREATE POLICY buildings_select ON public.buildings FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_building(landlord_id, id));
CREATE POLICY buildings_insert ON public.buildings FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY buildings_update ON public.buildings FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY buildings_delete ON public.buildings FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY caretaker_buildings_select ON public.caretaker_buildings FOR SELECT TO authenticated
  USING (private.is_member(landlord_id));
CREATE POLICY caretaker_buildings_insert ON public.caretaker_buildings FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY caretaker_buildings_update ON public.caretaker_buildings FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY caretaker_buildings_delete ON public.caretaker_buildings FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY units_select ON public.units FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_building(landlord_id, building_id));
CREATE POLICY units_insert ON public.units FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY units_update ON public.units FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY units_delete ON public.units FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY tenants_select ON public.tenants FOR SELECT TO authenticated
  USING (
    private.is_member(landlord_id)
    AND (
      private.member_role(landlord_id) <> 'caretaker'
      OR EXISTS (
        SELECT 1 FROM public.tenancies t
        WHERE t.tenant_id = tenants.id
          AND t.landlord_id = tenants.landlord_id
          AND private.can_access_tenancy(t.landlord_id, t.id)
      )
    )
  );
CREATE POLICY tenants_insert ON public.tenants FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY tenants_update ON public.tenants FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY tenants_delete ON public.tenants FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY tenancies_select ON public.tenancies FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_tenancy(landlord_id, id));
CREATE POLICY tenancies_insert ON public.tenancies FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY tenancies_update ON public.tenancies FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY tenancies_delete ON public.tenancies FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY charges_select ON public.charges FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_tenancy(landlord_id, tenancy_id));
CREATE POLICY charges_insert ON public.charges FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY charges_update ON public.charges FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY charges_delete ON public.charges FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY payments_select ON public.payments FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_tenancy(landlord_id, tenancy_id));
CREATE POLICY payments_insert ON public.payments FOR INSERT TO authenticated
  WITH CHECK (
    private.is_member(landlord_id)
    AND private.can_access_tenancy(landlord_id, tenancy_id)
    AND recorded_by = (SELECT auth.uid())
  );

CREATE POLICY water_bills_select ON public.water_bills FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_building(landlord_id, building_id));
CREATE POLICY water_bills_insert ON public.water_bills FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY water_bills_update ON public.water_bills FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY water_bills_delete ON public.water_bills FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY documents_select ON public.documents FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.can_access_tenancy(landlord_id, tenancy_id));
CREATE POLICY documents_insert ON public.documents FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY documents_update ON public.documents FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY documents_delete ON public.documents FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY statement_imports_select ON public.statement_imports FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.member_role(landlord_id) <> 'caretaker');
CREATE POLICY statement_imports_insert ON public.statement_imports FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY statement_imports_update ON public.statement_imports FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY statement_imports_delete ON public.statement_imports FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY statement_import_rows_select ON public.statement_import_rows FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.member_role(landlord_id) <> 'caretaker');
CREATE POLICY statement_import_rows_insert ON public.statement_import_rows FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY statement_import_rows_update ON public.statement_import_rows FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY statement_import_rows_delete ON public.statement_import_rows FOR DELETE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY audit_log_select ON public.audit_log FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.member_role(landlord_id) <> 'caretaker');

-- Old helpers are no longer referenced by policies or functions.
DROP FUNCTION IF EXISTS public.is_super_admin();
DROP FUNCTION IF EXISTS public.member_role(uuid);
DROP FUNCTION IF EXISTS public.is_member(uuid);
DROP FUNCTION IF EXISTS public.can_access_building(uuid, uuid);
DROP FUNCTION IF EXISTS public.can_access_tenancy(uuid, uuid);
DROP FUNCTION IF EXISTS public.set_updated_at();
DROP FUNCTION IF EXISTS public.write_audit_log();

-- Supabase's own event-trigger helper should not be RPC-callable.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'rls_auto_enable'
  ) THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM anon, authenticated;
  END IF;
END $$;

-- Cover foreign keys flagged by the advisor.
CREATE INDEX IF NOT EXISTS idx_caretaker_buildings_building ON public.caretaker_buildings(building_id);
CREATE INDEX IF NOT EXISTS idx_documents_tenancy ON public.documents(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON public.documents(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_landlord_members_user ON public.landlord_members(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_recorded_by ON public.payments(recorded_by);
CREATE INDEX IF NOT EXISTS idx_payments_voided_by ON public.payments(voided_by);
CREATE INDEX IF NOT EXISTS idx_statement_import_rows_landlord ON public.statement_import_rows(landlord_id);
CREATE INDEX IF NOT EXISTS idx_statement_import_rows_tenancy ON public.statement_import_rows(matched_tenancy_id);
CREATE INDEX IF NOT EXISTS idx_statement_imports_uploaded_by ON public.statement_imports(uploaded_by);
