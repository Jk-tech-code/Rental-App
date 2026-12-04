import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface TenantListItem {
  id: string;
  full_name: string;
  phone: string | null;
  unit_label: string | null;
}

export async function getTenants(): Promise<TenantListItem[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tenants")
    .select("id, full_name, phone")
    .eq("landlord_id", user.landlordIds[0])
    .order("full_name");
  if (error) throw new Error(error.message);

  const { data: tenancies } = await supabase
    .from("tenancies")
    .select("tenant_id, unit:units(label)")
    .eq("landlord_id", user.landlordIds[0])
    .eq("status", "active");

  const unitByTenant = new Map(
    ((tenancies ?? []) as Array<{ tenant_id: string; unit: { label: string } | null }>).map(
      (tenancy) => [tenancy.tenant_id, tenancy.unit?.label ?? null],
    ),
  );

  return (data ?? []).map((tenant) => ({
    id: tenant.id,
    full_name: tenant.full_name,
    phone: tenant.phone,
    unit_label: unitByTenant.get(tenant.id) ?? null,
  }));
}
