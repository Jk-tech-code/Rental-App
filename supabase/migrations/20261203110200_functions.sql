-- Ledger functions and audit triggers. Security-definer functions set an
-- explicit empty search_path and check authorization from the JWT claim.

CREATE FUNCTION public.write_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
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

CREATE TRIGGER payments_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();

CREATE TRIGGER charges_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.charges
  FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();

CREATE TRIGGER tenancies_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.tenancies
  FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();

CREATE TRIGGER landlord_members_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.landlord_members
  FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();

CREATE FUNCTION public.void_payment(p_payment_id uuid, p_reason text)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_payment public.payments;
BEGIN
  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF public.member_role(v_payment.landlord_id) NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can void a payment';
  END IF;

  IF coalesce(btrim(p_reason), '') = '' THEN
    RAISE EXCEPTION 'A void reason is required';
  END IF;

  IF v_payment.voided_at IS NOT NULL THEN
    RAISE EXCEPTION 'Payment is already voided';
  END IF;

  UPDATE public.payments
     SET voided_at = now(),
         voided_by = (SELECT auth.uid()),
         void_reason = p_reason
   WHERE id = p_payment_id
  RETURNING * INTO v_payment;

  RETURN v_payment;
END $$;

CREATE FUNCTION public.generate_monthly_charges(p_period date, p_landlord_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inserted integer;
BEGIN
  IF p_landlord_id IS NULL THEN
    IF NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Only a super admin can generate charges for all landlords';
    END IF;
  ELSIF public.member_role(p_landlord_id) NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can generate charges';
  END IF;

  WITH inserted AS (
    INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description)
    SELECT t.landlord_id,
           t.id,
           p_period,
           'rent',
           t.rent_amount,
           p_period + (t.due_day - 1),
           'Rent ' || to_char(p_period, 'YYYY-MM')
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

CREATE FUNCTION public.apply_late_fees(p_as_of date, p_landlord_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_period date := date_trunc('month', p_as_of)::date;
  v_inserted integer;
BEGIN
  IF p_landlord_id IS NULL THEN
    IF NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Only a super admin can apply late fees for all landlords';
    END IF;
  ELSIF public.member_role(p_landlord_id) NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can apply late fees';
  END IF;

  WITH inserted AS (
    INSERT INTO public.charges (landlord_id, tenancy_id, period, type, amount, due_date, description)
    SELECT t.landlord_id,
           t.id,
           v_period,
           'late_fee',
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
       AND p_as_of > v_period + (t.due_day - 1)
                      + (t.late_fee_rule ->> 'grace_days')::integer
       AND (p_landlord_id IS NULL OR t.landlord_id = p_landlord_id)
    ON CONFLICT (tenancy_id, period) WHERE type = 'late_fee' DO NOTHING
    RETURNING 1
  )
  SELECT count(*) INTO v_inserted FROM inserted;

  RETURN v_inserted;
END $$;

REVOKE ALL ON FUNCTION public.write_audit_log() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.void_payment(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.generate_monthly_charges(date, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_late_fees(date, uuid) FROM PUBLIC;

-- Trigger functions also need EXECUTE for the role that fires the trigger.
GRANT EXECUTE ON FUNCTION public.write_audit_log() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.void_payment(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.generate_monthly_charges(date, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.apply_late_fees(date, uuid) TO authenticated, service_role;
