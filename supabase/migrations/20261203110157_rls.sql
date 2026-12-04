-- RLS on every table. Caretakers read only their assigned buildings and can
-- only insert payments. No UPDATE or DELETE policy exists for payments.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landlords ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landlord_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caretaker_buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statement_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statement_import_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_super_admin());
CREATE POLICY profiles_admin_all ON public.profiles FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY landlords_select ON public.landlords FOR SELECT TO authenticated
  USING (public.is_member(id));
CREATE POLICY landlords_admin_all ON public.landlords FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY landlord_members_select ON public.landlord_members FOR SELECT TO authenticated
  USING (public.is_member(landlord_id));
CREATE POLICY landlord_members_admin_all ON public.landlord_members FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY buildings_select ON public.buildings FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_building(landlord_id, id));
CREATE POLICY buildings_owner_all ON public.buildings FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY caretaker_buildings_select ON public.caretaker_buildings FOR SELECT TO authenticated
  USING (public.is_member(landlord_id));
CREATE POLICY caretaker_buildings_owner_all ON public.caretaker_buildings FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY units_select ON public.units FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_building(landlord_id, building_id));
CREATE POLICY units_owner_all ON public.units FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY tenants_select ON public.tenants FOR SELECT TO authenticated
  USING (
    public.is_member(landlord_id)
    AND (
      public.member_role(landlord_id) <> 'caretaker'
      OR EXISTS (
        SELECT 1 FROM public.tenancies t
        WHERE t.tenant_id = tenants.id
          AND t.landlord_id = tenants.landlord_id
          AND public.can_access_tenancy(t.landlord_id, t.id)
      )
    )
  );
CREATE POLICY tenants_owner_all ON public.tenants FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY tenancies_select ON public.tenancies FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_tenancy(landlord_id, id));
CREATE POLICY tenancies_owner_all ON public.tenancies FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY charges_select ON public.charges FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_tenancy(landlord_id, tenancy_id));
CREATE POLICY charges_owner_all ON public.charges FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY payments_select ON public.payments FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_tenancy(landlord_id, tenancy_id));
CREATE POLICY payments_insert ON public.payments FOR INSERT TO authenticated
  WITH CHECK (
    public.is_member(landlord_id)
    AND public.can_access_tenancy(landlord_id, tenancy_id)
    AND recorded_by = (SELECT auth.uid())
  );

CREATE POLICY water_bills_select ON public.water_bills FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_building(landlord_id, building_id));
CREATE POLICY water_bills_owner_all ON public.water_bills FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY documents_select ON public.documents FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.can_access_tenancy(landlord_id, tenancy_id));
CREATE POLICY documents_owner_all ON public.documents FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY statement_imports_select ON public.statement_imports FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.member_role(landlord_id) <> 'caretaker');
CREATE POLICY statement_imports_owner_all ON public.statement_imports FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY statement_import_rows_select ON public.statement_import_rows FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.member_role(landlord_id) <> 'caretaker');
CREATE POLICY statement_import_rows_owner_all ON public.statement_import_rows FOR ALL TO authenticated
  USING (public.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (public.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY audit_log_select ON public.audit_log FOR SELECT TO authenticated
  USING (public.is_member(landlord_id) AND public.member_role(landlord_id) <> 'caretaker');
