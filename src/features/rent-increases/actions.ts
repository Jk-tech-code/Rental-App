"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { rentIncreaseSchema } from "@/features/expenses/schemas";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export async function createRentIncrease(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = rentIncreaseSchema.safeParse({
    tenancy_id: formData.get("tenancy_id"),
    new_amount: Number(formData.get("new_amount")),
    effective_date: formData.get("effective_date"),
    notice_date: formData.get("notice_date"),
    reason: formData.get("reason") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord can create rent increases" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  // Get current rent amount
  const { data: tenancy } = await supabase
    .from("tenancies")
    .select("rent_amount")
    .eq("id", parsed.data.tenancy_id)
    .eq("landlord_id", landlordId)
    .single();

  if (!tenancy) {
    return { error: "Tenancy not found" };
  }

  if (parsed.data.new_amount <= tenancy.rent_amount) {
    return { error: "New amount must be greater than current rent" };
  }

  // Record the rent increase
  const { error } = await supabase.from("rent_increases").insert({
    landlord_id: landlordId,
    tenancy_id: parsed.data.tenancy_id,
    old_amount: tenancy.rent_amount,
    new_amount: parsed.data.new_amount,
    effective_date: parsed.data.effective_date,
    notice_date: parsed.data.notice_date,
    reason: parsed.data.reason,
    created_by: user.id,
  });

  if (error) {
    return { error: "Could not record rent increase" };
  }

  revalidatePath("/rent-increases");
  return { success: true, message: "Rent increase recorded" };
}

export async function listRentIncreases() {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data } = await supabase
    .from("rent_increases")
    .select("*, tenancy:tenancies(unit:units(label), tenant:tenants(full_name))")
    .eq("landlord_id", landlordId)
    .order("effective_date", { ascending: false });

  return data ?? [];
}
