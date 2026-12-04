-- Core ledger schema. Money is integer KES; every business table has landlord_id.

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  is_super_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.landlords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  email text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.landlord_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('landlord', 'caretaker')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (landlord_id, user_id)
);

CREATE TABLE public.buildings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  name text NOT NULL,
  location text,
  water_mode text NOT NULL DEFAULT 'none'
    CHECK (water_mode IN ('none', 'shared_meter', 'individual', 'flat')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.caretaker_buildings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  building_id uuid NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (landlord_id, user_id, building_id)
);

CREATE TABLE public.units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  building_id uuid NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  label text NOT NULL,
  unit_type text,
  default_rent integer NOT NULL DEFAULT 0 CHECK (default_rent >= 0),
  status text NOT NULL DEFAULT 'vacant' CHECK (status IN ('vacant', 'occupied')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (building_id, label)
);

CREATE TABLE public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  alt_phone text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tenancies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  unit_id uuid NOT NULL REFERENCES public.units(id) ON DELETE RESTRICT,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  end_date date,
  rent_amount integer NOT NULL CHECK (rent_amount >= 0),
  deposit_amount integer NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  due_day integer NOT NULL DEFAULT 1 CHECK (due_day BETWEEN 1 AND 31),
  late_fee_rule jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE public.charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid NOT NULL REFERENCES public.tenancies(id) ON DELETE RESTRICT,
  period date NOT NULL,
  type text NOT NULL CHECK (type IN ('rent', 'water', 'service', 'late_fee', 'deposit', 'other')),
  amount integer NOT NULL CHECK (amount >= 0),
  due_date date,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid NOT NULL REFERENCES public.tenancies(id) ON DELETE RESTRICT,
  amount integer NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('mpesa', 'cash', 'bank')),
  reference text,
  paid_on date NOT NULL,
  recorded_by uuid NOT NULL REFERENCES auth.users(id),
  voided_at timestamptz,
  voided_by uuid REFERENCES auth.users(id),
  void_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (voided_at IS NULL OR (voided_by IS NOT NULL AND coalesce(btrim(void_reason), '') <> ''))
);

CREATE TABLE public.water_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  building_id uuid NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  period date NOT NULL,
  total_amount integer NOT NULL CHECK (total_amount >= 0),
  split_method text NOT NULL
    CHECK (split_method IN ('equal', 'per_occupied_unit', 'flat_per_unit')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (building_id, period)
);

CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  type text NOT NULL,
  storage_path text NOT NULL,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.statement_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  uploaded_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.statement_import_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  import_id uuid NOT NULL REFERENCES public.statement_imports(id) ON DELETE CASCADE,
  raw jsonb NOT NULL DEFAULT '{}'::jsonb,
  amount integer CHECK (amount IS NULL OR amount >= 0),
  reference text,
  paid_on date,
  matched_tenancy_id uuid REFERENCES public.tenancies(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'matched', 'ignored', 'posted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL,
  actor_id uuid,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id uuid,
  before jsonb,
  after jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

-- One updated_at trigger per mutable table; dynamic SQL uses %I identifiers.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'landlords', 'landlord_members', 'buildings', 'caretaker_buildings',
    'units', 'tenants', 'tenancies', 'charges', 'payments', 'water_bills',
    'documents', 'statement_imports', 'statement_import_rows'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I_set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t, t
    );
  END LOOP;
END $$;

CREATE INDEX idx_landlord_members_landlord ON public.landlord_members(landlord_id);
CREATE INDEX idx_caretaker_buildings_user ON public.caretaker_buildings(user_id);
CREATE INDEX idx_buildings_landlord ON public.buildings(landlord_id);
CREATE INDEX idx_units_landlord ON public.units(landlord_id);
CREATE INDEX idx_units_building ON public.units(building_id);
CREATE INDEX idx_tenants_landlord ON public.tenants(landlord_id);
CREATE INDEX idx_tenancies_landlord ON public.tenancies(landlord_id);
CREATE INDEX idx_tenancies_unit ON public.tenancies(unit_id);
CREATE INDEX idx_tenancies_tenant ON public.tenancies(tenant_id);
CREATE INDEX idx_charges_landlord ON public.charges(landlord_id);
CREATE INDEX idx_charges_tenancy_period ON public.charges(tenancy_id, period);
CREATE INDEX idx_payments_landlord ON public.payments(landlord_id);
CREATE INDEX idx_payments_tenancy ON public.payments(tenancy_id);
CREATE INDEX idx_water_bills_landlord ON public.water_bills(landlord_id);
CREATE INDEX idx_documents_landlord ON public.documents(landlord_id);
CREATE INDEX idx_statement_imports_landlord ON public.statement_imports(landlord_id);
CREATE INDEX idx_statement_import_rows_import ON public.statement_import_rows(import_id);
CREATE INDEX idx_audit_log_landlord_at ON public.audit_log(landlord_id, at);

CREATE UNIQUE INDEX idx_charges_rent_unique
  ON public.charges(tenancy_id, period) WHERE type = 'rent';
CREATE UNIQUE INDEX idx_charges_late_fee_unique
  ON public.charges(tenancy_id, period) WHERE type = 'late_fee';
CREATE UNIQUE INDEX idx_payments_reference
  ON public.payments(landlord_id, reference) WHERE reference IS NOT NULL;
