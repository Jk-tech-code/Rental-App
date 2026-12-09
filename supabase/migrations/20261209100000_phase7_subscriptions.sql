-- Phase 7: Platform subscriptions (Paystack) for landlord plans.

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  plan_code text NOT NULL CHECK (plan_code IN ('starter', 'professional', 'enterprise')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('active', 'cancelled', 'expired', 'pending')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  paystack_reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_subscriptions_landlord ON public.subscriptions(landlord_id);
CREATE INDEX idx_subscriptions_status ON public.subscriptions(status);
CREATE UNIQUE INDEX idx_subscriptions_reference
  ON public.subscriptions(paystack_reference)
  WHERE paystack_reference IS NOT NULL;

CREATE TRIGGER subscriptions_set_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Only landlords (not caretakers) manage their own billing.
CREATE POLICY "subscriptions_select_landlord" ON public.subscriptions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = subscriptions.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "subscriptions_insert_landlord" ON public.subscriptions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = subscriptions.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "subscriptions_update_landlord" ON public.subscriptions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = subscriptions.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "subscriptions_superadmin_all" ON public.subscriptions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );
