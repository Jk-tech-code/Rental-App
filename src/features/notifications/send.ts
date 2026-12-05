import type { SupabaseClient } from "@supabase/supabase-js";

import { formatKES } from "@/lib/money";
import type { Database } from "@/types/database";

import { normalizePhone, reminderKind, renderSmsTemplate, type ReminderKind } from "./reminders";
import type { SmsProvider } from "./provider";

type Client = SupabaseClient<Database>;

interface TenancyRow {
  id: string;
  rent_amount: number;
  due_day: number;
  tenant: { full_name: string; phone: string | null } | null;
  unit: { label: string } | null;
  tenant_sms_prefs: Array<{ sms_enabled: boolean; opted_out_at: string | null }> | null;
}

export interface ReminderResult {
  sent: number;
  failed: number;
  skipped: number;
}

/** Sends due-date reminders for one landlord. Never logs personal data. */
export async function sendRemindersForLandlord(
  supabase: Client,
  provider: SmsProvider,
  landlordId: string,
  asOf: string,
): Promise<ReminderResult> {
  const result: ReminderResult = { sent: 0, failed: 0, skipped: 0 };

  const { data: settings, error: settingsError } = await supabase
    .from("sms_settings")
    .select("enabled, days_before, days_after, template_before, template_due, template_after")
    .eq("landlord_id", landlordId)
    .maybeSingle();
  if (settingsError || !settings?.enabled) return result;

  const { data: tenancies, error: tenancyError } = await supabase
    .from("tenancies")
    .select(
      "id, rent_amount, due_day, tenant:tenants(full_name, phone), unit:units(label), tenant_sms_prefs(sms_enabled, opted_out_at)",
    )
    .eq("landlord_id", landlordId)
    .eq("status", "active");
  if (tenancyError || !tenancies) return result;

  const { data: balances } = await supabase
    .from("tenancy_balances")
    .select("tenancy_id, balance")
    .eq("landlord_id", landlordId)
    .gt("balance", 0);
  const owed = new Map((balances ?? []).map((row) => [row.tenancy_id, row.balance]));

  const period = asOf.slice(0, 7);
  for (const tenancy of tenancies as unknown as TenancyRow[]) {
    const pref = tenancy.tenant_sms_prefs?.[0];
    if (!pref?.sms_enabled || pref.opted_out_at) {
      result.skipped += 1;
      continue;
    }
    if (!owed.has(tenancy.id) || !tenancy.tenant?.phone) {
      result.skipped += 1;
      continue;
    }

    const dueDate = `${period}-${String(tenancy.due_day).padStart(2, "0")}`;
    const kind = reminderKind(dueDate, asOf, settings.days_before, settings.days_after);
    if (!kind) {
      result.skipped += 1;
      continue;
    }

    let phone: string;
    try {
      phone = normalizePhone(tenancy.tenant.phone);
    } catch {
      result.skipped += 1;
      continue;
    }

    const templateField = templateFor(kind, settings);
    const message = renderSmsTemplate(templateField, {
      tenant: tenancy.tenant.full_name,
      unit: tenancy.unit?.label ?? "",
      amount: formatKES(owed.get(tenancy.id) ?? 0),
      due_date: dueDate,
    });

    const { data: spent, error: spendError } = await supabase.rpc("spend_sms_credits", {
      p_landlord_id: landlordId,
      p_count: 1,
    });
    if (spendError || !spent) {
      result.skipped += 1;
      continue;
    }

    const sendResult = await provider.send({ to: phone, message });
    if (sendResult.ok) {
      await supabase.from("sms_log").insert({
        landlord_id: landlordId,
        tenancy_id: tenancy.id,
        recipient: phone,
        message,
        reminder_kind: kind,
        status: "sent",
        provider_id: sendResult.providerId ?? null,
      });
      result.sent += 1;
    } else {
      await supabase.rpc("refund_sms_credits", { p_landlord_id: landlordId, p_count: 1 });
      await supabase.from("sms_log").insert({
        landlord_id: landlordId,
        tenancy_id: tenancy.id,
        recipient: phone,
        message,
        reminder_kind: kind,
        status: "failed",
      });
      result.failed += 1;
    }
  }

  return result;
}

function templateFor(
  kind: ReminderKind,
  settings: {
    template_before: string;
    template_due: string;
    template_after: string;
  },
): string {
  if (kind === "before") return settings.template_before;
  if (kind === "due") return settings.template_due;
  return settings.template_after;
}
