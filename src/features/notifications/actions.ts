"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { createAfricasTalkingProvider } from "./provider";
import { topUpCreditsSchema, updateSmsSettingsSchema, updateTenantSmsPrefSchema } from "./schemas";
import { sendRemindersForLandlord } from "./send";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export async function updateSmsSettings(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can change SMS settings" };
  }
  if (!user.landlordIds.length) return { error: "No landlord association found" };

  const parsed = updateSmsSettingsSchema.safeParse({
    enabled: formData.get("enabled") === "on",
    days_before: Number(formData.get("days_before")),
    days_after: Number(formData.get("days_after")),
    template_before: formData.get("template_before"),
    template_due: formData.get("template_due"),
    template_after: formData.get("template_after"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.from("sms_settings").upsert({
    landlord_id: user.landlordIds[0],
    ...parsed.data,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: "Could not save SMS settings" };

  revalidatePath("/settings/sms");
  return { success: true };
}

export async function updateTenantSmsPref(
  tenancyId: string,
  smsEnabled: boolean,
): Promise<ActionState> {
  const parsed = updateTenantSmsPrefSchema.safeParse({ tenancyId, smsEnabled });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can change notification preferences" };
  }
  if (!user.landlordIds.length) return { error: "No landlord association found" };

  const supabase = await createClient();
  const { error } = await supabase.from("tenant_sms_prefs").upsert({
    landlord_id: user.landlordIds[0],
    tenancy_id: parsed.data.tenancyId,
    sms_enabled: parsed.data.smsEnabled,
    opted_out_at: parsed.data.smsEnabled ? null : new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: "Could not save the preference" };

  revalidatePath("/settings/sms");
  return { success: true };
}

export async function sendReminders(): Promise<ActionState> {
  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can send reminders" };
  }
  if (!user.landlordIds.length) return { error: "No landlord association found" };

  try {
    const provider = createAfricasTalkingProvider();
    const supabase = await createClient();
    const result = await sendRemindersForLandlord(
      supabase,
      provider,
      user.landlordIds[0],
      new Date().toISOString().slice(0, 10),
    );
    revalidatePath("/settings/sms");
    return {
      success: true,
      message: `Sent ${result.sent}, failed ${result.failed}, skipped ${result.skipped}`,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not send reminders" };
  }
}

export async function topUpCredits(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireSessionUser();
  if (user.role !== "super_admin") return { error: "Only a super admin can add SMS credits" };

  const parsed = topUpCreditsSchema.safeParse({
    landlordId: formData.get("landlordId"),
    credits: Number(formData.get("credits")),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("sms_settings")
    .select("credit_balance")
    .eq("landlord_id", parsed.data.landlordId)
    .maybeSingle();
  const { error } = await supabase.from("sms_settings").upsert({
    landlord_id: parsed.data.landlordId,
    credit_balance: (settings?.credit_balance ?? 0) + parsed.data.credits,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: "Could not add credits" };

  revalidatePath("/settings/sms");
  return { success: true };
}
