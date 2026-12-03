-- Caretakers can insert payments but can never update, delete or void them.
-- Voiding is landlord-only and is written to the audit log.

INSERT INTO auth.users (id, email) VALUES
  ('10000000-0000-4000-8000-000000000011', 'pay-landlord@example.com'),
  ('10000000-0000-4000-8000-000000000013', 'pay-caretaker@example.com');

INSERT INTO public.landlords (id, name) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Payment Landlord');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('10000000-0000-4000-8000-000000000011', 'Payment Landlord', false),
  ('10000000-0000-4000-8000-000000000013', 'Payment Caretaker', false);

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000011', 'landlord'),
  ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000013', 'caretaker');

INSERT INTO public.buildings (id, landlord_id, name, water_mode) VALUES
  ('10000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000001', 'Payment Building', 'none');

INSERT INTO public.caretaker_buildings (landlord_id, user_id, building_id) VALUES
  ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000021');

INSERT INTO public.units (id, landlord_id, building_id, label, default_rent, status) VALUES
  ('10000000-0000-4000-8000-000000000031', '10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000021', 'P1', 10000, 'occupied');

INSERT INTO public.tenants (id, landlord_id, full_name, phone) VALUES
  ('10000000-0000-4000-8000-000000000041', '10000000-0000-4000-8000-000000000001', 'Payment Tenant', '0712345678');

INSERT INTO public.tenancies (
  id, landlord_id, unit_id, tenant_id, start_date, rent_amount, due_day, status
) VALUES (
  '10000000-0000-4000-8000-000000000051', '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000031', '10000000-0000-4000-8000-000000000041',
  '2026-01-01', 10000, 5, 'active'
);

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-4000-8000-000000000013';

INSERT INTO public.payments (
  id, landlord_id, tenancy_id, amount, method, reference, paid_on, recorded_by
) VALUES (
  '10000000-0000-4000-8000-000000000072', '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000051', 5000, 'cash', NULL, '2026-01-06',
  '10000000-0000-4000-8000-000000000013'
);

UPDATE public.payments SET amount = 9999
  WHERE id = '10000000-0000-4000-8000-000000000072';

DELETE FROM public.payments
  WHERE id = '10000000-0000-4000-8000-000000000072';

DO $$
DECLARE v_amount integer; v_count integer; v_denied boolean := false;
BEGIN
  SELECT amount INTO v_amount FROM public.payments
    WHERE id = '10000000-0000-4000-8000-000000000072';
  IF v_amount IS DISTINCT FROM 5000 THEN
    RAISE EXCEPTION 'caretaker edited a payment: amount is %', v_amount;
  END IF;

  SELECT count(*) INTO v_count FROM public.payments
    WHERE id = '10000000-0000-4000-8000-000000000072';
  IF v_count <> 1 THEN RAISE EXCEPTION 'caretaker deleted a payment'; END IF;

  BEGIN
    PERFORM public.void_payment(
      '10000000-0000-4000-8000-000000000072'::uuid, 'caretaker attempt'
    );
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'caretaker was allowed to void a payment'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.generate_monthly_charges('2026-12-01'::date);
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'caretaker generated charges globally'; END IF;
END $$;

SET LOCAL request.jwt.claim.sub = '10000000-0000-4000-8000-000000000011';

SELECT public.void_payment(
  '10000000-0000-4000-8000-000000000072'::uuid, 'duplicate entry'
);

DO $$
DECLARE v_count integer; v_voided timestamptz;
BEGIN
  SELECT voided_at INTO v_voided FROM public.payments
    WHERE id = '10000000-0000-4000-8000-000000000072';
  IF v_voided IS NULL THEN RAISE EXCEPTION 'void_payment did not mark the payment'; END IF;

  SELECT count(*) INTO v_count FROM public.audit_log
    WHERE entity = 'payments'
      AND entity_id = '10000000-0000-4000-8000-000000000072';
  IF v_count < 1 THEN RAISE EXCEPTION 'void_payment did not write an audit entry'; END IF;
END $$;
