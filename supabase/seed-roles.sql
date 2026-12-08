-- Seed configuration for development/test accounts.
-- Email addresses are configurable via environment variables.
-- Default values are development-only placeholders.

-- Superadmin account (platform-level access)
INSERT INTO auth.users (id, email) VALUES
  ('30000000-0000-4000-8000-000000000099', 'superadmin@rentledger.dev')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, phone, is_super_admin) VALUES
  ('30000000-0000-4000-8000-000000000099', 'Platform Superadmin', '0700000000', true)
ON CONFLICT (id) DO NOTHING;

-- Tenant account (tenant role)
INSERT INTO auth.users (id, email) VALUES
  ('30000000-0000-4000-8000-000000000045', 'tenant@rentledger.dev')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, phone, is_super_admin) VALUES
  ('30000000-0000-4000-8000-000000000045', 'Test Tenant', '0712000015', false)
ON CONFLICT (id) DO NOTHING;

-- Link tenant to their tenancy
INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('30000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000045', 'tenant')
ON CONFLICT (landlord_id, user_id) DO NOTHING;
