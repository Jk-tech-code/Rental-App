-- SMS reminder settings, per-tenancy preferences, credit balance and send log.

CREATE TABLE public.sms_settings (
  landlord_id uuid PRIMARY KEY REFERENCES public.landlords(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  days_before integer NOT NULL DEFAULT 3 CHECK (days_before BETWEEN 0 AND 30),
  days_after integer NOT NULL DEFAULT 5 CHECK (days_after BETWEEN 0 AND 30),
  template_before text NOT NULL DEFAULT 'Hi {tenant}, rent for {unit} of {amount} is due on {due_date}.',
  template_due text NOT NULL DEFAULT 'Hi {tenant}, rent for {unit} of {amount} is due today.',
  template_after text NOT NULL DEFAULT 'Hi {tenant}, rent for {unit} of {amount} is overdue. Please pay.',
  credit_balance integer NOT NULL DEFAULT 0 CHECK (credit_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tenant_sms_prefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  sms_enabled boolean NOT NULL DEFAULT true,
  opted_out_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenancy_id)
);

CREATE TABLE public.sms_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid REFERENCES public.tenancies(id) ON DELETE SET NULL,
  recipient text NOT NULL,
  message text NOT NULL,
  reminder_kind text CHECK (reminder_kind IN ('before', 'due', 'after', 'manual')),
  status text NOT NULL CHECK (status IN ('sent', 'failed')),
  provider_id text,
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tenant_sms_prefs_landlord ON public.tenant_sms_prefs(landlord_id);
CREATE INDEX idx_sms_log_landlord_sent ON public.sms_log(landlord_id, sent_at);

CREATE TRIGGER sms_settings_set_updated_at BEFORE UPDATE ON public.sms_settings
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
CREATE TRIGGER tenant_sms_prefs_set_updated_at BEFORE UPDATE ON public.tenant_sms_prefs
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.sms_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_sms_prefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY sms_settings_select ON public.sms_settings FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.member_role(landlord_id) <> 'caretaker');
CREATE POLICY sms_settings_insert ON public.sms_settings FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY sms_settings_update ON public.sms_settings FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY tenant_sms_prefs_select ON public.tenant_sms_prefs FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.member_role(landlord_id) <> 'caretaker');
CREATE POLICY tenant_sms_prefs_insert ON public.tenant_sms_prefs FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));
CREATE POLICY tenant_sms_prefs_update ON public.tenant_sms_prefs FOR UPDATE TO authenticated
  USING (private.member_role(landlord_id) IN ('landlord', 'super_admin'))
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

CREATE POLICY sms_log_select ON public.sms_log FOR SELECT TO authenticated
  USING (private.is_member(landlord_id) AND private.member_role(landlord_id) <> 'caretaker');
CREATE POLICY sms_log_insert ON public.sms_log FOR INSERT TO authenticated
  WITH CHECK (private.member_role(landlord_id) IN ('landlord', 'super_admin'));

-- Atomically spend credits. Privileged implementation in private, invoker wrapper in public.
CREATE OR REPLACE FUNCTION private.spend_sms_credits(p_landlord_id uuid, p_count integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_balance integer;
BEGIN
  IF p_count <= 0 THEN RAISE EXCEPTION 'Credit count must be positive'; END IF;
  IF coalesce(private.member_role(p_landlord_id), '') NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Only a landlord or super admin can spend SMS credits';
  END IF;

  SELECT credit_balance INTO v_balance FROM public.sms_settings WHERE landlord_id = p_landlord_id;
  IF v_balance IS NULL OR v_balance < p_count THEN RETURN false; END IF;

  UPDATE public.sms_settings
     SET credit_balance = credit_balance - p_count
   WHERE landlord_id = p_landlord_id;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION private.spend_sms_credits(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.spend_sms_credits(uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.spend_sms_credits(p_landlord_id uuid, p_count integer)
RETURNS boolean
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.spend_sms_credits(p_landlord_id, p_count) $$;

REVOKE ALL ON FUNCTION public.spend_sms_credits(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.spend_sms_credits(uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.refund_sms_credits(p_landlord_id uuid, p_count integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_count <= 0 THEN RAISE EXCEPTION 'Credit count must be positive'; END IF;
  UPDATE public.sms_settings
     SET credit_balance = credit_balance + p_count
   WHERE landlord_id = p_landlord_id;
END $$;

REVOKE ALL ON FUNCTION private.refund_sms_credits(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.refund_sms_credits(uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.refund_sms_credits(p_landlord_id uuid, p_count integer)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.refund_sms_credits(p_landlord_id, p_count) $$;

REVOKE ALL ON FUNCTION public.refund_sms_credits(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.refund_sms_credits(uuid, integer) TO authenticated, service_role;
