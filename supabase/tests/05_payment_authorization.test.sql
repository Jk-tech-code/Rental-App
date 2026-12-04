-- Payment authorization and immutability, proven under RLS as the app roles.
-- Runs inside the harness transaction; all fixtures roll back.

INSERT INTO auth.users (id, email) VALUES
  ('70000000-0000-4000-8000-000000000011', 'landlord-a@test.local'),
  ('70000000-0000-4000-8000-000000000013', 'caretaker-a@test.local'),
  ('80000000-0000-4000-8000-000000000011', 'landlord-b@test.local');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('70000000-0000-4000-8000-000000000011', 'Landlord A', false),
  ('70000000-0000-4000-8000-000000000013', 'Caretaker A', false),
  ('80000000-0000-4000-8000-000000000011', 'Landlord B', false);

INSERT INTO public.landlords (id, name) VALUES
  ('70000000-0000-4000-8000-000000000001', 'Landlord A'),
  ('80000000-0000-4000-8000-000000000001', 'Landlord B');

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000011', 'landlord'),
  ('70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000013', 'caretaker'),
  ('80000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000011', 'landlord');

INSERT INTO public.buildings (id, landlord_id, name) VALUES
  ('70000000-0000-4000-8000-000000000021', '70000000-0000-4000-8000-000000000001', 'A Building'),
  ('80000000-0000-4000-8000-000000000021', '80000000-0000-4000-8000-000000000001', 'B Building');

INSERT INTO public.units (id, landlord_id, building_id, label, default_rent, status) VALUES
  ('70000000-0000-4000-8000-000000000031', '70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000021', 'A1', 10000, 'occupied'),
  ('80000000-0000-4000-8000-000000000031', '80000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000021', 'B1', 8000, 'occupied');

INSERT INTO public.tenants (id, landlord_id, full_name) VALUES
  ('70000000-0000-4000-8000-000000000041', '70000000-0000-4000-8000-000000000001', 'Tenant A'),
  ('80000000-0000-4000-8000-000000000041', '80000000-0000-4000-8000-000000000001', 'Tenant B');

INSERT INTO public.tenancies (id, landlord_id, unit_id, tenant_id, start_date, rent_amount, due_day, status) VALUES
  ('70000000-0000-4000-8000-000000000051', '70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000031', '70000000-0000-4000-8000-000000000041', '2026-01-01', 10000, 5, 'active'),
  ('80000000-0000-4000-8000-000000000051', '80000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000031', '80000000-0000-4000-8000-000000000041', '2026-01-01', 8000, 5, 'active');

INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description) VALUES
  ('70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000051', '2026-12-01', 'rent', 10000, '2026-12-05', 'Rent A');

INSERT INTO public.payments (
  id, landlord_id, tenancy_id, amount, method, reference, paid_on, recorded_by,
  voided_at, voided_by, void_reason
) VALUES
  ('70000000-0000-4000-8000-000000000071', '70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000051', 6000, 'cash', NULL, '2026-12-04', '70000000-0000-4000-8000-000000000013', NULL, NULL, NULL),
  ('70000000-0000-4000-8000-000000000072', '70000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000051', 4000, 'cash', NULL, '2026-12-05', '70000000-0000-4000-8000-000000000013', '2026-12-06 09:00:00+03', '70000000-0000-4000-8000-000000000011', 'duplicate'),
  ('80000000-0000-4000-8000-000000000071', '80000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000051', 5000, 'cash', NULL, '2026-12-04', '80000000-0000-4000-8000-000000000011', NULL, NULL, NULL);

-- 1. A caretaker cannot void a payment.
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '70000000-0000-4000-8000-000000000013';

DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.void_payment('70000000-0000-4000-8000-000000000071'::uuid, 'caretaker attempt');
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'caretaker was allowed to void a payment';
  END IF;
END $$;

-- 2. A landlord cannot read or void another landlord's payments.
SET LOCAL request.jwt.claim.sub = '70000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_count integer; v_denied boolean := false;
BEGIN
  SELECT count(*) INTO v_count FROM public.payments
    WHERE id = '80000000-0000-4000-8000-000000000071';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'landlord A can read landlord B payment';
  END IF;

  BEGIN
    PERFORM public.void_payment('80000000-0000-4000-8000-000000000071'::uuid, 'cross-landlord');
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'landlord A was allowed to void landlord B payment';
  END IF;
END $$;

-- 3. A duplicate M-Pesa reference is rejected for the same landlord.
SET LOCAL request.jwt.claim.sub = '80000000-0000-4000-8000-000000000011';

INSERT INTO public.payments (id, landlord_id, tenancy_id, amount, method, reference, paid_on, recorded_by)
VALUES ('80000000-0000-4000-8000-000000000072', '80000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000051', 2000, 'mpesa', 'DUP001', '2026-12-06', '80000000-0000-4000-8000-000000000011');

DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.payments (id, landlord_id, tenancy_id, amount, method, reference, paid_on, recorded_by)
    VALUES ('80000000-0000-4000-8000-000000000073', '80000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000051', 3000, 'mpesa', 'DUP001', '2026-12-07', '80000000-0000-4000-8000-000000000011');
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'duplicate M-Pesa reference was accepted';
  END IF;
END $$;

-- 4. A voided payment is excluded from the derived balance.
SET LOCAL request.jwt.claim.sub = '70000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_charges integer; v_paid integer; v_balance integer;
BEGIN
  SELECT total_charges, total_paid, balance INTO v_charges, v_paid, v_balance
    FROM public.tenancy_balances
   WHERE tenancy_id = '70000000-0000-4000-8000-000000000051';

  IF v_charges <> 10000 THEN
    RAISE EXCEPTION 'expected 10000 charges, got %', v_charges;
  END IF;
  IF v_paid <> 6000 THEN
    RAISE EXCEPTION 'voided 4000 payment was counted: total paid %', v_paid;
  END IF;
  IF v_balance <> 4000 THEN
    RAISE EXCEPTION 'expected 4000 balance, got %', v_balance;
  END IF;
END $$;
