-- Bulk import authorization and transactional creation.

INSERT INTO auth.users (id, email) VALUES
  ('90000000-0000-4000-8000-000000000011', 'bulk-landlord@test.local'),
  ('90000000-0000-4000-8000-000000000013', 'bulk-caretaker@test.local');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('90000000-0000-4000-8000-000000000011', 'Bulk Landlord', false),
  ('90000000-0000-4000-8000-000000000013', 'Bulk Caretaker', false);

INSERT INTO public.landlords (id, name) VALUES
  ('90000000-0000-4000-8000-000000000001', 'Bulk Landlord');

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('90000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000011', 'landlord'),
  ('90000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000013', 'caretaker');

INSERT INTO public.buildings (id, landlord_id, name) VALUES
  ('90000000-0000-4000-8000-000000000021', '90000000-0000-4000-8000-000000000001', 'Bulk Building');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '90000000-0000-4000-8000-000000000013';

DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.bulk_import_tenancies(
      '90000000-0000-4000-8000-000000000001'::uuid,
      '[{"building":"Bulk Building","unit_label":"U1","default_rent":10000,"tenant_name":"T","start_date":"2026-01-01","rent_amount":10000,"due_day":5}]'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'caretaker was allowed to bulk import'; END IF;
END $$;

SET LOCAL request.jwt.claim.sub = '90000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_result jsonb; v_units integer; v_tenancies integer;
BEGIN
  SELECT public.bulk_import_tenancies(
    '90000000-0000-4000-8000-000000000001'::uuid,
    '[{"building":"Bulk Building","unit_label":"U1","default_rent":10000,"tenant_name":"Bulk Tenant","start_date":"2026-01-01","rent_amount":10000,"due_day":5}]'::jsonb
  ) INTO v_result;

  IF (v_result->>'created')::integer <> 1 THEN
    RAISE EXCEPTION 'expected 1 created tenancy, got %', v_result->>'created';
  END IF;

  SELECT count(*) INTO v_units FROM public.units
    WHERE landlord_id = '90000000-0000-4000-8000-000000000001' AND label = 'U1';
  SELECT count(*) INTO v_tenancies FROM public.tenancies
    WHERE landlord_id = '90000000-0000-4000-8000-000000000001';

  IF v_units <> 1 OR v_tenancies <> 1 THEN
    RAISE EXCEPTION 'bulk import did not create unit and tenancy';
  END IF;
END $$;
