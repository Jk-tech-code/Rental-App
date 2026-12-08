-- Phase 1: MFA settings, Daraja payment configs, notification providers.

-- MFA settings for superadmin TOTP-based authentication.
CREATE TABLE public.mfa_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  mfa_enabled boolean NOT NULL DEFAULT false,
  totp_secret text,
  backup_codes text[] NOT NULL DEFAULT '{}',
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Daraja payment configuration per organization (landlord).
-- Stores consumer key/secret, passkey, shortcode, callback URL.
-- Never expose these to client; only server-side access.
CREATE TABLE public.payment_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL UNIQUE REFERENCES public.landlords(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'daraja' CHECK (provider IN ('daraja')),
  shortcode_type text CHECK (shortcode_type IN ('paybill', 'till')),
  shortcode text,
  consumer_key text,
  consumer_secret text,
  passkey text,
  callback_url text,
  is_active boolean NOT NULL DEFAULT false,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Notification provider abstraction: SMS now, WhatsApp later.
-- Configures which provider to use per organization.
CREATE TABLE public.notification_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('sms_africastalking', 'whatsapp')),
  config jsonb NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (landlord_id, provider)
);

-- updated_at triggers
CREATE TRIGGER mfa_settings_set_updated_at
  BEFORE UPDATE ON public.mfa_settings
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER payment_configs_set_updated_at
  BEFORE UPDATE ON public.payment_configs
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER notification_providers_set_updated_at
  BEFORE UPDATE ON public.notification_providers
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Indexes
CREATE INDEX idx_mfa_settings_user ON public.mfa_settings(user_id);
CREATE INDEX idx_payment_configs_landlord ON public.payment_configs(landlord_id);
CREATE INDEX idx_notification_providers_landlord ON public.notification_providers(landlord_id);

-- RLS policies

-- MFA settings: only the user themselves can read/update their own MFA settings.
-- Superadmin can read all MFA settings for administrative purposes.
ALTER TABLE public.mfa_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mfa_settings_select_own" ON public.mfa_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "mfa_settings_insert_own" ON public.mfa_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "mfa_settings_update_own" ON public.mfa_settings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "mfa_settings_delete_own" ON public.mfa_settings
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "mfa_settings_superadmin_all" ON public.mfa_settings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );

-- Payment configs: only landlord members can read their own org's config.
-- Superadmin can read all for administrative purposes.
ALTER TABLE public.payment_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payment_configs_select_landlord_member" ON public.payment_configs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = payment_configs.landlord_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "payment_configs_update_landlord_member" ON public.payment_configs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = payment_configs.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "payment_configs_insert_landlord_member" ON public.payment_configs
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = payment_configs.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "payment_configs_superadmin_all" ON public.payment_configs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );

-- Notification providers: same isolation as payment configs.
ALTER TABLE public.notification_providers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notification_providers_select_landlord_member" ON public.notification_providers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = notification_providers.landlord_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "notification_providers_update_landlord_member" ON public.notification_providers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = notification_providers.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "notification_providers_insert_landlord_member" ON public.notification_providers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = notification_providers.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "notification_providers_superadmin_all" ON public.notification_providers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );
