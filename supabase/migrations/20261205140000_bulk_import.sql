-- Bulk import of units, tenants and tenancies in one transaction per file.
-- Privileged implementation lives in private; the public wrapper is SECURITY INVOKER.

CREATE OR REPLACE FUNCTION private.bulk_import_tenancies(p_landlord_id uuid, p_rows jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text;
  v_row jsonb;
  v_building_id uuid;
  v_unit_id uuid;
  v_tenant_id uuid;
  v_created integer := 0;
  v_errors jsonb := '[]'::jsonb;
BEGIN
  v_role := private.member_role(p_landlord_id);
  IF coalesce(v_role, '') NOT IN ('landlord', 'super_admin') THEN
    RAISE EXCEPTION 'Not authorized to import for this landlord';
  END IF;

  FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows)
  LOOP
    BEGIN
      SELECT id INTO v_building_id
        FROM public.buildings
       WHERE landlord_id = p_landlord_id AND name = v_row->>'building';

      IF v_building_id IS NULL THEN
        v_errors := v_errors || jsonb_build_array(
          jsonb_build_object('unit', v_row->>'unit_label', 'error', 'Building not found')
        );
        CONTINUE;
      END IF;

      INSERT INTO public.units (landlord_id, building_id, label, unit_type, default_rent, status)
      VALUES (
        p_landlord_id, v_building_id, v_row->>'unit_label', v_row->>'unit_type',
        (v_row->>'default_rent')::integer, 'vacant'
      )
      ON CONFLICT (building_id, label) DO NOTHING
      RETURNING id INTO v_unit_id;

      IF v_unit_id IS NULL THEN
        SELECT id INTO v_unit_id
          FROM public.units
         WHERE building_id = v_building_id AND label = v_row->>'unit_label';
      END IF;

      INSERT INTO public.tenants (landlord_id, full_name, phone)
      VALUES (p_landlord_id, v_row->>'tenant_name', nullif(v_row->>'phone', ''))
      RETURNING id INTO v_tenant_id;

      INSERT INTO public.tenancies (
        landlord_id, unit_id, tenant_id, start_date, rent_amount, due_day, status
      )
      VALUES (
        p_landlord_id, v_unit_id, v_tenant_id, (v_row->>'start_date')::date,
        (v_row->>'rent_amount')::integer, (v_row->>'due_day')::integer, 'active'
      );

      UPDATE public.units SET status = 'occupied' WHERE id = v_unit_id;
      v_created := v_created + 1;
    EXCEPTION WHEN OTHERS THEN
      v_errors := v_errors || jsonb_build_array(
        jsonb_build_object('unit', v_row->>'unit_label', 'error', SQLERRM)
      );
    END;
  END LOOP;

  RETURN jsonb_build_object('created', v_created, 'errors', v_errors);
END $$;

REVOKE ALL ON FUNCTION private.bulk_import_tenancies(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.bulk_import_tenancies(uuid, jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.bulk_import_tenancies(p_landlord_id uuid, p_rows jsonb)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.bulk_import_tenancies(p_landlord_id, p_rows) $$;

REVOKE ALL ON FUNCTION public.bulk_import_tenancies(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bulk_import_tenancies(uuid, jsonb) TO authenticated, service_role;
