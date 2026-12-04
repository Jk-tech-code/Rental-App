"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { generateChargesSchema, lateFeesSchema } from "./schemas";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

async function authorizeLedgerJob(
  landlordIdFromForm: string | undefined,
): Promise<{ landlordId: string | null } | { error: string }> {
  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can run this job" };
  }
  return {
    landlordId:
      user.role === "super_admin" && landlordIdFromForm
        ? landlordIdFromForm
        : (user.landlordIds[0] ?? null),
  };
}

export async function generateCharges(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = generateChargesSchema.safeParse({
    period: formData.get("period"),
    landlordId: formData.get("landlordId") || undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const auth = await authorizeLedgerJob(parsed.data.landlordId);
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.rpc("generate_monthly_charges", {
    p_period: parsed.data.period,
    p_landlord_id: auth.landlordId ?? undefined,
  });
  if (error) return { error: error.message || "Could not generate charges" };

  revalidatePath("/dashboard");
  revalidatePath("/units");
  return { success: true };
}

export async function applyLateFees(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = lateFeesSchema.safeParse({
    asOf: formData.get("asOf"),
    landlordId: formData.get("landlordId") || undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const auth = await authorizeLedgerJob(parsed.data.landlordId);
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.rpc("apply_late_fees", {
    p_as_of: parsed.data.asOf,
    p_landlord_id: auth.landlordId ?? undefined,
  });
  if (error) return { error: error.message || "Could not apply late fees" };

  revalidatePath("/dashboard");
  revalidatePath("/units");
  return { success: true };
}

export async function createCharge(_state: ActionState, _formData: FormData) {
  // TODO: implement manual charge creation
  return { error: "Not implemented" };
}

export async function updateCharge(_state: ActionState, _formData: FormData) {
  // TODO: implement charge update
  return { error: "Not implemented" };
}

export async function deleteCharge(_id: string) {
  // TODO: implement charge deletion
  return { error: "Not implemented" };
}
