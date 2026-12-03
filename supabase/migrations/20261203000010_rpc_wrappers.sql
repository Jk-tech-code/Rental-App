-- Keep privileged implementations out of the RPC-exposed schema and expose
-- thin SECURITY INVOKER wrappers for server actions. The wrappers pass the
-- caller's JWT through, so the private functions still see auth.uid().

CREATE FUNCTION private.void_payment(p_payment_id uuid, p_reason text)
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

CREATE FUNCTION private.generate_monthly_charges(p_period date, p_landlord_id uuid DEFAULT NULL)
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

CREATE FUNCTION private.apply_late_fees(p_as_of date, p_landlord_id uuid DEFAULT NULL)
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

REVOKE ALL ON FUNCTION private.void_payment(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.generate_monthly_charges(date, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.apply_late_fees(date, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.void_payment(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.generate_monthly_charges(date, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.apply_late_fees(date, uuid) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.void_payment(uuid, text);
DROP FUNCTION IF EXISTS public.generate_monthly_charges(date, uuid);
DROP FUNCTION IF EXISTS public.apply_late_fees(date, uuid);

CREATE FUNCTION public.void_payment(p_payment_id uuid, p_reason text)
RETURNS public.payments LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.void_payment(p_payment_id, p_reason) $$;

CREATE FUNCTION public.generate_monthly_charges(p_period date, p_landlord_id uuid DEFAULT NULL)
RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.generate_monthly_charges(p_period, p_landlord_id) $$;

CREATE FUNCTION public.apply_late_fees(p_as_of date, p_landlord_id uuid DEFAULT NULL)
RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.apply_late_fees(p_as_of, p_landlord_id) $$;

REVOKE ALL ON FUNCTION public.void_payment(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.generate_monthly_charges(date, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_late_fees(date, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.void_payment(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.generate_monthly_charges(date, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.apply_late_fees(date, uuid) TO authenticated, service_role;
