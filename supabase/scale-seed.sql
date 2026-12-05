-- Optional scale fixture: 100 fake landlords, ~30 units each, 12 months of
-- charges and payments. NOT applied by `supabase db reset` — run manually on a
-- staging database only. Never run on production.

DO $$
DECLARE
  i integer;
  j integer;
  m integer;
  v_user uuid;
  v_landlord uuid;
  v_building uuid;
  v_unit uuid;
  v_tenant uuid;
  v_tenancy uuid;
BEGIN
  FOR i IN 1..100 LOOP
    v_user := gen_random_uuid();
    v_landlord := gen_random_uuid();
    v_building := gen_random_uuid();

    INSERT INTO auth.users (id, email, aud, role, email_confirmed_at, is_sso_user, is_anonymous)
    VALUES (v_user, 'scale-' || i || '@example.invalid', 'authenticated', 'authenticated', now(), false, false);

    INSERT INTO public.profiles (id, full_name, is_super_admin)
    VALUES (v_user, 'Scale Landlord ' || i, false);

    INSERT INTO public.landlords (id, name)
    VALUES (v_landlord, 'Scale Landlord ' || i);

    INSERT INTO public.landlord_members (landlord_id, user_id, role)
    VALUES (v_landlord, v_user, 'landlord');

    INSERT INTO public.buildings (id, landlord_id, name)
    VALUES (v_building, v_landlord, 'Scale Building ' || i);

    FOR j IN 1..30 LOOP
      v_unit := gen_random_uuid();
      v_tenant := gen_random_uuid();
      v_tenancy := gen_random_uuid();

      INSERT INTO public.units (id, landlord_id, building_id, label, default_rent, status)
      VALUES (v_unit, v_landlord, v_building, 'S' || i || '-' || j, 8000 + (j % 5) * 1000, 'occupied');

      INSERT INTO public.tenants (id, landlord_id, full_name, phone)
      VALUES (v_tenant, v_landlord, 'Scale Tenant ' || i || '-' || j, '0712' || lpad(i::text, 2, '0') || lpad(j::text, 4, '0'));

      INSERT INTO public.tenancies (
        id, landlord_id, unit_id, tenant_id, start_date, rent_amount, due_day, status
      )
      VALUES (v_tenancy, v_landlord, v_unit, v_tenant, '2026-01-01', 8000 + (j % 5) * 1000, 5, 'active');

      FOR m IN 1..12 LOOP
        INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description)
        VALUES (
          v_landlord, v_tenancy, (date '2026-01-01' + (m - 1) * interval '1 month')::date,
          'rent', 8000 + (j % 5) * 1000,
          (date '2026-01-05' + (m - 1) * interval '1 month')::date,
          'Rent'
        );
        INSERT INTO public.payments (landlord_id, tenancy_id, amount, method, paid_on, recorded_by)
        VALUES (
          v_landlord, v_tenancy, 8000 + (j % 5) * 1000, 'cash',
          (date '2026-01-04' + (m - 1) * interval '1 month')::date, v_user
        );
      END LOOP;
    END LOOP;
  END LOOP;
END $$;
