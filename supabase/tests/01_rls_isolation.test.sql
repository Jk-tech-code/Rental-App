-- A landlord can only see their own landlord row and units.
-- A caretaker can only see units in buildings assigned to them.
-- A super admin can see all landlords and units.

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'landlord-a@example.com'),
  ('b0000000-0000-4000-8000-000000000012', 'landlord-b@example.com'),
  ('c0000000-0000-4000-8000-000000000013', 'caretaker@example.com'),
  ('d0000000-0000-4000-8000-000000000014', 'admin@example.com');

INSERT INTO public.landlords (id, name) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Landlord A'),
  ('b0000000-0000-4000-8000-000000000002', 'Landlord B');

INSERT INTO public.profiles (id, full_name, is_super_admin) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'Landlord A', false),
  ('b0000000-0000-4000-8000-000000000012', 'Landlord B', false),
  ('c0000000-0000-4000-8000-000000000013', 'Caretaker', false),
  ('d0000000-0000-4000-8000-000000000014', 'Admin', true);

INSERT INTO public.landlord_members (landlord_id, user_id, role) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000011', 'landlord'),
  ('b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000012', 'landlord'),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000013', 'caretaker');

INSERT INTO public.buildings (id, landlord_id, name, water_mode) VALUES
  ('a0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000001', 'A Building', 'none'),
  ('b0000000-0000-4000-8000-000000000022', 'b0000000-0000-4000-8000-000000000002', 'B Building', 'none');

INSERT INTO public.caretaker_buildings (landlord_id, user_id, building_id) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000021');

INSERT INTO public.units (id, landlord_id, building_id, label, default_rent, status) VALUES
  ('a0000000-0000-4000-8000-000000000031', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000021', 'A1', 10000, 'vacant'),
  ('a0000000-0000-4000-8000-000000000032', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000021', 'A2', 10000, 'vacant'),
  ('b0000000-0000-4000-8000-000000000033', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000022', 'B1', 8000, 'vacant');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000011';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.landlords;
  IF v_count <> 1 THEN RAISE EXCEPTION 'landlord A sees % landlords, expected 1', v_count; END IF;

  SELECT count(*) INTO v_count FROM public.units
    WHERE landlord_id = 'a0000000-0000-4000-8000-000000000001';
  IF v_count <> 2 THEN RAISE EXCEPTION 'landlord A sees % units, expected 2', v_count; END IF;

  SELECT count(*) INTO v_count FROM public.units
    WHERE building_id = 'b0000000-0000-4000-8000-000000000022';
  IF v_count <> 0 THEN RAISE EXCEPTION 'landlord A can see landlord B units'; END IF;
END $$;

SET LOCAL request.jwt.claim.sub = 'b0000000-0000-4000-8000-000000000012';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.units
    WHERE landlord_id = 'b0000000-0000-4000-8000-000000000002';
  IF v_count <> 1 THEN RAISE EXCEPTION 'landlord B sees % units, expected 1', v_count; END IF;

  INSERT INTO public.units (landlord_id, building_id, label, default_rent, status)
  VALUES ('b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000022', 'B2', 8000, 'vacant');

  SELECT count(*) INTO v_count FROM public.units
    WHERE landlord_id = 'b0000000-0000-4000-8000-000000000002';
  IF v_count <> 2 THEN RAISE EXCEPTION 'landlord B cannot write their own unit'; END IF;
END $$;

-- Landlord B must not be able to write into landlord A's building.
DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.units (landlord_id, building_id, label, default_rent, status)
    VALUES ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000021', 'HACK', 1, 'vacant');
  EXCEPTION WHEN OTHERS THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'landlord B wrote into landlord A building'; END IF;
END $$;

SET LOCAL request.jwt.claim.sub = 'c0000000-0000-4000-8000-000000000013';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.units
    WHERE landlord_id = 'a0000000-0000-4000-8000-000000000001';
  IF v_count <> 2 THEN RAISE EXCEPTION 'caretaker sees % units, expected 2 assigned units', v_count; END IF;
END $$;

SET LOCAL request.jwt.claim.sub = 'd0000000-0000-4000-8000-000000000014';

DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.units
    WHERE landlord_id IN (
      'a0000000-0000-4000-8000-000000000001',
      'b0000000-0000-4000-8000-000000000002'
    );
  IF v_count <> 4 THEN RAISE EXCEPTION 'super admin sees % test units, expected 4', v_count; END IF;
END $$;
