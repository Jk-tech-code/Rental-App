import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface SmsSettingsRow {
  enabled: boolean;
  days_before: number;
  days_after: number;
  template_before: string;
  template_due: string;
  template_after: string;
  credit_balance: number;
}

export interface TenantPrefRow {
  tenancy_id: string;
  tenant_name: string;
  unit_label: string;
  phone: string | null;
  sms_enabled: boolean;
  opted_out_at: string | null;
}

export async function getSmsSettings(): Promise<SmsSettingsRow | null> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("sms_settings")
    .select(
      "enabled, days_before, days_after, template_before, template_due, template_after, credit_balance",
    )
    .eq("landlord_id", user.landlordIds[0])
    .maybeSingle();
  return (data as SmsSettingsRow | null) ?? null;
}

export async function getTenantPrefs(): Promise<TenantPrefRow[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const { data: tenancies } = await supabase
    .from("tenancies")
    .select("id, tenant:tenants(full_name, phone), unit:units(label)")
    .eq("landlord_id", user.landlordIds[0])
    .eq("status", "active");
  const { data: prefs } = await supabase
    .from("tenant_sms_prefs")
    .select("tenancy_id, sms_enabled, opted_out_at")
    .eq("landlord_id", user.landlordIds[0]);

  const prefByTenancy = new Map((prefs ?? []).map((pref) => [pref.tenancy_id, pref]));

  return (tenancies ?? []).map((tenancy) => {
    const pref = prefByTenancy.get(tenancy.id);
    return {
      tenancy_id: tenancy.id,
      tenant_name: tenancy.tenant?.full_name ?? "Unknown",
      unit_label: tenancy.unit?.label ?? "",
      phone: tenancy.tenant?.phone ?? null,
      sms_enabled: pref?.sms_enabled ?? true,
      opted_out_at: pref?.opted_out_at ?? null,
    };
  });
}

export async function getRecentSmsLog(limit = 20) {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("sms_log")
    .select("id, reminder_kind, status, sent_at, recipient")
    .eq("landlord_id", user.landlordIds[0])
    .order("sent_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
