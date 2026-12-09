-- Subscriptions are landlord-only: caretakers must not see billing,
-- landlords only see their own rows, super admins see all.

INSERT INTO auth.users (id, email) VALUES
  ('e0000000-0000-4000-8000-000000000011', 'sub-landlord-a@example.com'),
  ('e0000000-0000-4000-8000-000000000012', 'sub-landlord-b@example.com'),
  ('e0000000-0000-4000-8000-000000000013', 'sub-caretaker@example.com'),
  ('e0000000-0000-4000-8000-000000000014', 'sub-admin@example.com');

INSERT INTO public.landlords (id, name) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'Sub Landlord A'),
  ('e0000000-0000-4000-8000-000000000002', 'Sub Landlord B');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('e0000000-0000-4000-8000-000000000011', 'Sub Landlord A', false),
  ('e0000000-0000-4000-8000-000000000012', 'Sub Landlord B', false),
  ('e0000000-0000-4000-8000-000000000013', 'Sub Caretaker', false),
  ('e0000000-0000-4000-8000-000000000014', 'Sub Admin', true);

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000011', 'landlord'),
  ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000012', 'landlord'),
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000013', 'caretaker');

INSERT INTO public.subscriptions (id, landlord_id, plan_code, status, paystack_reference) VALUES
  ('e0000000-0000-4000-8000-000000000041', 'e0000000-0000-4000-8000-000000000001', 'starter', 'active', 'ref_sub_a'),
  ('e0000000-0000-4000-8000-000000000042', 'e0000000-0000-4000-8000-000000000002', 'professional', 'active', 'ref_sub_b');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'e0000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.subscriptions;
  IF v_count <> 1 THEN RAISE EXCEPTION 'landlord A sees % subscriptions, expected 1', v_count; END IF;
END $$;

RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'e0000000-0000-4000-8000-000000000013';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.subscriptions;
  IF v_count <> 0 THEN RAISE EXCEPTION 'caretaker sees % subscriptions, expected 0', v_count; END IF;
END $$;

RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'e0000000-0000-4000-8000-000000000011';

DO $$
BEGIN
  BEGIN
    INSERT INTO public.subscriptions (landlord_id, plan_code, status)
    VALUES ('e0000000-0000-4000-8000-000000000002', 'starter', 'pending');
    RAISE EXCEPTION 'landlord A inserted subscription for landlord B';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    NULL;
  END;
END $$;

RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'e0000000-0000-4000-8000-000000000014';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.subscriptions;
  IF v_count <> 2 THEN RAISE EXCEPTION 'super admin sees % subscriptions, expected 2', v_count; END IF;
END $$;

RESET ROLE;
