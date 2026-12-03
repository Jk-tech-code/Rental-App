-- Balances derive from charges minus non-voided payments.
-- Monthly charge generation and late fees are idempotent and set-based.
-- Money constraints reject negatives and duplicate M-Pesa references.

INSERT INTO auth.users (id, email) VALUES
  ('20000000-0000-4000-8000-000000000011', 'ledger-landlord@example.com');

INSERT INTO public.landlords (id, name) VALUES
  ('20000000-0000-4000-8000-000000000001', 'Ledger Landlord');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('20000000-0000-4000-8000-000000000011', 'Ledger Landlord', false);

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000011', 'landlord');

INSERT INTO public.buildings (id, landlord_id, name, water_mode) VALUES
  ('20000000-0000-4000-8000-000000000021', '20000000-0000-4000-8000-000000000001', 'Ledger Building', 'none');

INSERT INTO public.units (id, landlord_id, building_id, label, default_rent, status) VALUES
  ('20000000-0000-4000-8000-000000000031', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000021', 'L1', 10000, 'occupied'),
  ('20000000-0000-4000-8000-000000000032', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000021', 'L2', 8000, 'occupied');

INSERT INTO public.tenants (id, landlord_id, full_name, phone) VALUES
  ('20000000-0000-4000-8000-000000000041', '20000000-0000-4000-8000-000000000001', 'Ledger Tenant 1', '0711111111'),
  ('20000000-0000-4000-8000-000000000042', '20000000-0000-4000-8000-000000000001', 'Ledger Tenant 2', '0722222222');

INSERT INTO public.tenancies (
  id, landlord_id, unit_id, tenant_id, start_date, rent_amount, due_day, status, late_fee_rule
) VALUES
  ('20000000-0000-4000-8000-000000000051', '20000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000031', '20000000-0000-4000-8000-000000000041',
   '2019-12-01', 10000, 5, 'active', '{"grace_days": 5, "amount": 500}'::jsonb),
  ('20000000-0000-4000-8000-000000000052', '20000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000032', '20000000-0000-4000-8000-000000000042',
   '2019-12-01', 8000, 5, 'active', NULL);

INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description) VALUES
  ('20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000051',
   '2020-01-01', 'rent', 10000, '2020-01-05', 'Rent 2020-01');

INSERT INTO public.payments (
  id, landlord_id, tenancy_id, amount, method, paid_on, recorded_by, voided_at, voided_by, void_reason
) VALUES
  ('20000000-0000-4000-8000-000000000071', '20000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000051', 6000, 'cash', '2020-01-06',
   '20000000-0000-4000-8000-000000000011', NULL, NULL, NULL),
  ('20000000-0000-4000-8000-000000000072', '20000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000051', 4000, 'cash', '2020-01-07',
   '20000000-0000-4000-8000-000000000011', '2020-01-08',
   '20000000-0000-4000-8000-000000000011', 'duplicate entry');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '20000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_charges integer; v_paid integer; v_balance integer; v_inserted integer;
BEGIN
  SELECT total_charges, total_paid, balance
    INTO v_charges, v_paid, v_balance
    FROM public.tenancy_balances
    WHERE tenancy_id = '20000000-0000-4000-8000-000000000051';

  IF v_charges <> 10000 THEN RAISE EXCEPTION 'expected 10000 charges, got %', v_charges; END IF;
  IF v_paid <> 6000 THEN RAISE EXCEPTION 'voided payment was counted: %', v_paid; END IF;
  IF v_balance <> 4000 THEN RAISE EXCEPTION 'expected 4000 balance, got %', v_balance; END IF;

  -- Tenancy 1 already has a January charge; only tenancy 2 should be created.
  SELECT public.generate_monthly_charges('2020-01-01'::date, '20000000-0000-4000-8000-000000000001'::uuid) INTO v_inserted;
  IF v_inserted <> 1 THEN RAISE EXCEPTION 'expected 1 new January charge, got %', v_inserted; END IF;

  SELECT public.generate_monthly_charges('2020-01-01'::date, '20000000-0000-4000-8000-000000000001'::uuid) INTO v_inserted;
  IF v_inserted <> 0 THEN RAISE EXCEPTION 'generate_monthly_charges is not idempotent'; END IF;

  SELECT public.generate_monthly_charges('2020-02-01'::date, '20000000-0000-4000-8000-000000000001'::uuid) INTO v_inserted;
  IF v_inserted < 1 THEN RAISE EXCEPTION 'generate_monthly_charges inserted nothing'; END IF;

  SELECT public.generate_monthly_charges('2020-02-01'::date, '20000000-0000-4000-8000-000000000001'::uuid) INTO v_inserted;
  IF v_inserted <> 0 THEN RAISE EXCEPTION 'generate_monthly_charges is not idempotent'; END IF;

  SELECT count(*) INTO v_charges FROM public.charges
    WHERE tenancy_id = '20000000-0000-4000-8000-000000000051'
      AND period = '2020-02-01' AND type = 'rent';
  IF v_charges <> 1 THEN RAISE EXCEPTION 'expected 1 rent charge, got %', v_charges; END IF;
END $$;

DO $$
DECLARE v_fees integer;
BEGIN
  SELECT public.apply_late_fees('2020-01-20'::date, '20000000-0000-4000-8000-000000000001'::uuid) INTO v_fees;
  IF v_fees <> 1 THEN RAISE EXCEPTION 'expected 1 late fee, got %', v_fees; END IF;

  SELECT public.apply_late_fees('2020-01-20'::date, '20000000-0000-4000-8000-000000000001'::uuid) INTO v_fees;
  IF v_fees <> 0 THEN RAISE EXCEPTION 'apply_late_fees is not idempotent'; END IF;

  SELECT count(*) INTO v_fees FROM public.charges
    WHERE tenancy_id = '20000000-0000-4000-8000-000000000052'
      AND type = 'late_fee';
  IF v_fees <> 0 THEN RAISE EXCEPTION 'late fee applied without a signed-agreement rule'; END IF;
END $$;

DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description)
    VALUES ('20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000051',
            '2020-01-01', 'other', -1, '2020-01-05', 'negative');
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'negative money amount was accepted'; END IF;
END $$;

DO $$
DECLARE v_denied boolean := false;
BEGIN
  INSERT INTO public.payments (landlord_id, tenancy_id, amount, method, reference, paid_on, recorded_by)
  VALUES ('20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000051',
          1000, 'mpesa', 'DUP123', '2020-01-09', '20000000-0000-4000-8000-000000000011');
  BEGIN
    INSERT INTO public.payments (landlord_id, tenancy_id, amount, method, reference, paid_on, recorded_by)
    VALUES ('20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000051',
            2000, 'mpesa', 'DUP123', '2020-01-10', '20000000-0000-4000-8000-000000000011');
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'duplicate M-Pesa reference was accepted'; END IF;
END $$;
