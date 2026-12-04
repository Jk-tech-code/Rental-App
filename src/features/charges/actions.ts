"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { splitWaterBill, type WaterSplitMethod } from "@/features/fees/water";

import {
  createChargeSchema,
  generateChargesSchema,
  lateFeesSchema,
  postWaterBillSchema,
} from "./schemas";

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

export async function createCharge(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createChargeSchema.safeParse({
    tenancyId: formData.get("tenancyId"),
    period: formData.get("period"),
    type: formData.get("type"),
    amount: Number(formData.get("amount")),
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can add charges" };
  }

  const supabase = await createClient();
  const { data: tenancy } = await supabase
    .from("tenancies")
    .select("landlord_id")
    .eq("id", parsed.data.tenancyId)
    .single();
  if (!tenancy) return { error: "Tenancy not found" };
  if (user.role === "landlord" && !user.landlordIds.includes(tenancy.landlord_id)) {
    return { error: "Not authorized for this tenancy" };
  }

  const { error } = await supabase.from("charges").insert({
    landlord_id: tenancy.landlord_id,
    tenancy_id: parsed.data.tenancyId,
    period: parsed.data.period,
    type: parsed.data.type,
    amount: parsed.data.amount,
    due_date: parsed.data.dueDate ?? null,
    description: parsed.data.description ?? null,
  });
  if (error) return { error: "Could not add charge" };

  revalidatePath("/dashboard");
  revalidatePath("/payments");
  return { success: true };
}

export async function postWaterBill(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = postWaterBillSchema.safeParse({ waterBillId: formData.get("waterBillId") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can post water bills" };
  }

  const supabase = await createClient();
  const { data: bill } = await supabase
    .from("water_bills")
    .select("landlord_id, building_id, period, total_amount, split_method")
    .eq("id", parsed.data.waterBillId)
    .single();
  if (!bill) return { error: "Water bill not found" };
  if (user.role === "landlord" && !user.landlordIds.includes(bill.landlord_id)) {
    return { error: "Not authorized for this water bill" };
  }

  const { data: units } = await supabase
    .from("units")
    .select("id, status")
    .eq("building_id", bill.building_id);
  const { data: tenancies } = await supabase
    .from("tenancies")
    .select("id, unit_id")
    .eq("landlord_id", bill.landlord_id)
    .eq("status", "active");

  const allUnits = units ?? [];
  const occupiedUnits = allUnits.filter((unit) => unit.status === "occupied");
  const amounts = splitWaterBill({
    totalAmount: bill.total_amount,
    totalUnits: allUnits.length,
    occupiedUnits: occupiedUnits.length,
    method: bill.split_method as WaterSplitMethod,
  });

  const tenancyByUnit = new Map((tenancies ?? []).map((tenancy) => [tenancy.unit_id, tenancy.id]));
  const { data: existing } = await supabase
    .from("charges")
    .select("tenancy_id")
    .eq("landlord_id", bill.landlord_id)
    .eq("period", bill.period)
    .eq("type", "water");
  const alreadyPosted = new Set((existing ?? []).map((charge) => charge.tenancy_id));

  for (const [index, amount] of amounts.entries()) {
    const tenancyId = tenancyByUnit.get(occupiedUnits[index].id);
    if (!tenancyId || alreadyPosted.has(tenancyId)) continue;

    const { error } = await supabase.from("charges").insert({
      landlord_id: bill.landlord_id,
      tenancy_id: tenancyId,
      period: bill.period,
      type: "water",
      amount,
      due_date: bill.period,
      description: `Water (${bill.split_method})`,
    });
    if (error) return { error: "Could not post water charges" };
  }

  revalidatePath("/dashboard");
  revalidatePath("/payments");
  return { success: true };
}

export async function updateCharge(_state: ActionState, _formData: FormData) {
  // TODO: implement charge update
  return { error: "Not implemented" };
}

export async function deleteCharge(_id: string) {
  // TODO: implement charge deletion
  return { error: "Not implemented" };
}
