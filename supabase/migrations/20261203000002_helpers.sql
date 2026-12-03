-- RLS helpers. STABLE and SECURITY DEFINER so they bypass RLS without
-- recursion, and call auth.uid() as (select ...) so it is evaluated once.

CREATE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(
    (SELECT p.is_super_admin FROM public.profiles p WHERE p.id = (SELECT auth.uid())),
    false
  )
$$;

CREATE FUNCTION public.member_role(p_landlord_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN public.is_super_admin() THEN 'super_admin'
    ELSE (
      SELECT m.role::text FROM public.landlord_members m
      WHERE m.landlord_id = p_landlord_id AND m.user_id = (SELECT auth.uid())
    )
  END
$$;

CREATE FUNCTION public.is_member(p_landlord_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.landlord_members m
    WHERE m.landlord_id = p_landlord_id AND m.user_id = (SELECT auth.uid())
  )
$$;

CREATE FUNCTION public.can_access_building(p_landlord_id uuid, p_building_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_super_admin()
    OR public.member_role(p_landlord_id) = 'landlord'
    OR EXISTS (
      SELECT 1 FROM public.caretaker_buildings cb
      WHERE cb.landlord_id = p_landlord_id
        AND cb.user_id = (SELECT auth.uid())
        AND cb.building_id = p_building_id
    )
$$;

CREATE FUNCTION public.can_access_tenancy(p_landlord_id uuid, p_tenancy_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_super_admin()
    OR public.member_role(p_landlord_id) = 'landlord'
    OR EXISTS (
      SELECT 1
      FROM public.tenancies t
      JOIN public.units u ON u.id = t.unit_id
      JOIN public.caretaker_buildings cb
        ON cb.building_id = u.building_id AND cb.landlord_id = t.landlord_id
      WHERE t.id = p_tenancy_id
        AND t.landlord_id = p_landlord_id
        AND cb.user_id = (SELECT auth.uid())
    )
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.member_role(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_access_building(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_access_tenancy(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.member_role(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_access_building(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_access_tenancy(uuid, uuid) TO authenticated, service_role;
