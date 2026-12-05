-- SMS settings RLS, credit spending and opt-out preferences.

INSERT INTO auth.users (id, email) VALUES
  ('91000000-0000-4000-8000-000000000011', 'sms-landlord@test.local'),
  ('91000000-0000-4000-8000-000000000013', 'sms-caretaker@test.local');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('91000000-0000-4000-8000-000000000011', 'SMS Landlord', false),
  ('91000000-0000-4000-8000-000000000013', 'SMS Caretaker', false);

INSERT INTO public.landlords (id, name) VALUES
  ('91000000-0000-4000-8000-000000000001', 'SMS Landlord');

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('91000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000011', 'landlord'),
  ('91000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000013', 'caretaker');

INSERT INTO public.buildings (id, landlord_id, name) VALUES
  ('91000000-0000-4000-8000-000000000021', '91000000-0000-4000-8000-000000000001', 'SMS Building');
INSERT INTO public.units (id, landlord_id, building_id, label, default_rent, status) VALUES
  ('91000000-0000-4000-8000-000000000031', '91000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000021', 'U1', 10000, 'occupied');
INSERT INTO public.tenants (id, landlord_id, full_name, phone) VALUES
  ('91000000-0000-4000-8000-000000000041', '91000000-0000-4000-8000-000000000001', 'SMS Tenant', '0712345678');
INSERT INTO public.tenancies (id, landlord_id, unit_id, tenant_id, start_date, rent_amount, due_day, status) VALUES
  ('91000000-0000-4000-8000-000000000051', '91000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000031', '91000000-0000-4000-8000-000000000041', '2026-01-01', 10000, 5, 'active');
INSERT INTO public.sms_settings (landlord_id, enabled, credit_balance) VALUES
  ('91000000-0000-4000-8000-000000000001', true, 2);

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '91000000-0000-4000-8000-000000000013';

DO $$
DECLARE v_count integer; v_enabled boolean;
BEGIN
  SELECT count(*) INTO v_count FROM public.sms_settings
    WHERE landlord_id = '91000000-0000-4000-8000-000000000001';
  IF v_count <> 0 THEN RAISE EXCEPTION 'caretaker can read SMS settings'; END IF;

  -- RLS hides the row from the caretaker, so the UPDATE affects zero rows.
  UPDATE public.sms_settings SET enabled = false
    WHERE landlord_id = '91000000-0000-4000-8000-000000000001';
END $$;

RESET ROLE;

DO $$
DECLARE v_enabled boolean;
BEGIN
  SELECT enabled INTO v_enabled FROM public.sms_settings
    WHERE landlord_id = '91000000-0000-4000-8000-000000000001';
  IF NOT v_enabled THEN RAISE EXCEPTION 'caretaker was allowed to update SMS settings'; END IF;
END $$;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '91000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_spent boolean; v_balance integer;
BEGIN
  SELECT public.spend_sms_credits('91000000-0000-4000-8000-000000000001'::uuid, 2) INTO v_spent;
  IF NOT v_spent THEN RAISE EXCEPTION 'credit spend failed'; END IF;

  SELECT public.spend_sms_credits('91000000-0000-4000-8000-000000000001'::uuid, 1) INTO v_spent;
  IF v_spent THEN RAISE EXCEPTION 'overspend allowed'; END IF;

  SELECT credit_balance INTO v_balance FROM public.sms_settings
    WHERE landlord_id = '91000000-0000-4000-8000-000000000001';
  IF v_balance <> 0 THEN RAISE EXCEPTION 'wrong balance after spend: %', v_balance; END IF;

  INSERT INTO public.tenant_sms_prefs (landlord_id, tenancy_id, sms_enabled, opted_out_at)
  VALUES ('91000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000051', false, now());

  SELECT count(*) INTO v_balance FROM public.tenant_sms_prefs
    WHERE tenancy_id = '91000000-0000-4000-8000-000000000051' AND opted_out_at IS NOT NULL;
  IF v_balance <> 1 THEN RAISE EXCEPTION 'opt-out was not stored'; END IF;
END $$;
