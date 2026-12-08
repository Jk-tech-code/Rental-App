-- Phase 4: Expenses, checklists, rent increases, maintenance requests.

-- Property expenses (maintenance, repairs, utilities, etc.)
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  building_id uuid REFERENCES public.buildings(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('maintenance', 'repair', 'utility', 'insurance', 'tax', 'other')),
  description text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  incurred_on date NOT NULL,
  receipt_path text,
  recorded_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Move-in/move-out checklists
CREATE TABLE public.checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('move_in', 'move_out')),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  completed_at timestamptz,
  completed_by uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenancy_id, type)
);

-- Rent increase history
CREATE TABLE public.rent_increases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  tenancy_id uuid NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  old_amount integer NOT NULL CHECK (old_amount >= 0),
  new_amount integer NOT NULL CHECK (new_amount > 0),
  effective_date date NOT NULL,
  notice_date date NOT NULL,
  reason text,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (new_amount > old_amount)
);

-- Maintenance requests
CREATE TABLE public.maintenance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL REFERENCES public.landlords(id) ON DELETE CASCADE,
  unit_id uuid REFERENCES public.units(id) ON DELETE CASCADE,
  tenancy_id uuid REFERENCES public.tenancies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  reported_by uuid REFERENCES auth.users(id),
  assigned_to uuid REFERENCES auth.users(id),
  estimated_cost integer CHECK (estimated_cost IS NULL OR estimated_cost >= 0),
  actual_cost integer CHECK (actual_cost IS NULL OR actual_cost >= 0),
  completed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_expenses_landlord ON public.expenses(landlord_id);
CREATE INDEX idx_expenses_building ON public.expenses(building_id);
CREATE INDEX idx_expenses_incurred_on ON public.expenses(incurred_on);
CREATE INDEX idx_checklists_landlord ON public.checklists(landlord_id);
CREATE INDEX idx_checklists_tenancy ON public.checklists(tenancy_id);
CREATE INDEX idx_rent_increases_landlord ON public.rent_increases(landlord_id);
CREATE INDEX idx_rent_increases_tenancy ON public.rent_increases(tenancy_id);
CREATE INDEX idx_rent_increases_effective ON public.rent_increases(effective_date);
CREATE INDEX idx_maintenance_requests_landlord ON public.maintenance_requests(landlord_id);
CREATE INDEX idx_maintenance_requests_unit ON public.maintenance_requests(unit_id);
CREATE INDEX idx_maintenance_requests_status ON public.maintenance_requests(status);

-- RLS policies
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rent_increases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;

-- Expenses policies
CREATE POLICY "expenses_select_landlord_member" ON public.expenses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = expenses.landlord_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "expenses_insert_landlord_member" ON public.expenses
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = expenses.landlord_id
        AND user_id = auth.uid()
        AND role IN ('landlord', 'caretaker')
    )
  );

CREATE POLICY "expenses_update_landlord" ON public.expenses
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = expenses.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "expenses_delete_landlord" ON public.expenses
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = expenses.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "expenses_superadmin_all" ON public.expenses
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );

-- Checklists policies
CREATE POLICY "checklists_select_landlord_member" ON public.checklists
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = checklists.landlord_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "checklists_insert_landlord_member" ON public.checklists
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = checklists.landlord_id
        AND user_id = auth.uid()
        AND role IN ('landlord', 'caretaker')
    )
  );

CREATE POLICY "checklists_update_landlord_member" ON public.checklists
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = checklists.landlord_id
        AND user_id = auth.uid()
        AND role IN ('landlord', 'caretaker')
    )
  );

CREATE POLICY "checklists_superadmin_all" ON public.checklists
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );

-- Rent increases policies
CREATE POLICY "rent_increases_select_landlord_member" ON public.rent_increases
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = rent_increases.landlord_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "rent_increases_insert_landlord" ON public.rent_increases
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = rent_increases.landlord_id
        AND user_id = auth.uid()
        AND role = 'landlord'
    )
  );

CREATE POLICY "rent_increases_superadmin_all" ON public.rent_increases
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );

-- Maintenance requests policies
CREATE POLICY "maintenance_requests_select_landlord_member" ON public.maintenance_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = maintenance_requests.landlord_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "maintenance_requests_insert_landlord_member" ON public.maintenance_requests
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = maintenance_requests.landlord_id
        AND user_id = auth.uid()
        AND role IN ('landlord', 'caretaker')
    )
  );

CREATE POLICY "maintenance_requests_update_landlord_member" ON public.maintenance_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.landlord_members
      WHERE landlord_id = maintenance_requests.landlord_id
        AND user_id = auth.uid()
        AND role IN ('landlord', 'caretaker')
    )
  );

CREATE POLICY "maintenance_requests_superadmin_all" ON public.maintenance_requests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND is_super_admin = true
    )
  );
