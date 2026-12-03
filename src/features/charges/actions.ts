"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";

import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const generateChargesSchema = z.object({
  period: z.iso.date(),
  landlordId: z.uuid().optional(),
});

const lateFeesSchema = z.object({
  asOf: z.iso.date(),
  landlordId: z.uuid().optional(),
});

const recordPaymentSchema = z.object({
  tenancyId: z.uuid(),
  amount: z.number().int().positive(),
  method: z.enum(["mpesa", "cash", "bank"]),
  reference: z.string().optional(),
  paidOn: z.iso.date(),
});

const voidPaymentSchema = z.object({
  paymentId: z.uuid(),
  reason: z.string().min(1, "Void reason is required"),
});

async function getUserLandlordId() {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) throw new Error("User has no landlord association");
  return { landlordId: user.landlordIds[0], userRole: user.role ?? "caretaker" };
}

async function assertLandlordOrSuperAdmin(landlordId: string, userRole: string) {
  if (!["landlord", "super_admin"].includes(userRole)) {
    throw new Error("Only landlords and super admins can manage charges");
  }
}

export async function generateMonthlyCharges(
  _state: ActionState,
  formData: FormData,
) {
  const parsed = generateChargesSchema.safeParse({
    period: formData.get("period"),
    landlordId: formData.get("landlordId") || undefined,
  });
  if (!parsed.success) return { error: "Invalid period" };

  const supabase = await createClient();
  const user = await requireSessionUser();
  if (!user.landlordIds.length) throw new Error("User has no landlord association");

  const landlordId = user.role === "super_admin" && formData.get("landlordId")
    ? String(formData.get("landlordId"))
    : user.landlordIds[0];

  if (user.role !== "super_admin" && user.role !== "landlord") {
    return { error: "Only landlords and super admins can generate charges" };
  }

  const { error } = await supabase.rpc("generate_monthly_charges", {
    p_period: parsed.data.period,
    p_landlord_id: user.role === "super_admin" && parsed.data.landlordId ? parsed.data.landlordId : undefined,
  });

  if (error) return { error: error.message };

  revalidatePath("/charges");
  return { success: true };
}

export async function applyLateFees(
  _state: ActionState,
  formData: FormData,
) {
  const parsed = lateFeesSchema.safeParse({
    asOf: formData.get("asOf"),
    landlordId: formData.get("landlordId") || undefined,
  });
  if (!parsed.success) return { error: "Invalid date" };

  const supabase = await createClient();
  const user = await requireSessionUser();
  if (!user.landlordIds.length) throw new Error("User has no landlord association");

  if (user.role !== "super_admin" && user.role !== "landlord") {
    return { error: "Only landlords and super admins can apply late fees" };
  }

  const { error } = await supabase.rpc("apply_late_fees", {
    p_as_of: parsed.data.asOf,
    p_landlord_id: user.role === "super_admin" && parsed.data.landlordId ? parsed.data.landlordId : undefined,
  });

  if (error) return { error: error.message };

  revalidatePath("/charges");
  return { success: true };
}

export async function createCharge(_state: ActionState, formData: FormData) {
  // TODO: implement manual charge creation
  return { error: "Not implemented" };
}

export async function updateCharge(_state: ActionState, formData: FormData) {
  // TODO: implement charge update
  return { error: "Not implemented" };
}

export async function deleteCharge(id: string) {
  // TODO: implement charge deletion
  return { error: "Not implemented" };
}

export async function recordPayment(_state: ActionState, formData: FormData) {
  const parsed = recordPaymentSchema.safeParse({
    tenancyId: formData.get("tenancyId"),
    amount: Number(formData.get("amount")),
    method: formData.get("method"),
    reference: formData.get("reference") || undefined,
    paidOn: formData.get("paidOn"),
  });
  if (!parsed.success) return { error: "Invalid payment data" };

  const supabase = await createClient();
  const user = await requireSessionUser();
  if (!user.landlordIds.length) throw new Error("User has no landlord association");

  if (user.role === "caretaker") {
    const supabaseClient = await createClient();
    const { data: tenancy } = await supabaseClient
      .from("tenancies")
      .select("landlord_id")
      .eq("id", parsed.data.tenancyId)
      .single();
    if (!tenancy || !user.landlordIds.includes(tenancy.landlord_id)) {
      return { error: "Not authorized for this tenancy" };
    }
  }

  const { data, error } = await supabase.from("payments").insert({
    landlord_id: user.landlordIds[0],
    tenancy_id: parsed.data.tenancyId,
    amount: parsed.data.amount,
    method: parsed.data.method,
    reference: parsed.data.reference || null,
    paid_on: parsed.data.paidOn,
    recorded_by: user.id,
  }).select().single();

  if (error) {
    if (error.code === "23505") return { error: "Duplicate M-Pesa reference" };
    return { error: "Could not record payment" };
  }

  revalidatePath("/payments");
  return { success: true };
}

export async function voidPayment(_state: ActionState, formData: FormData) {
  const parsed = voidPaymentSchema.safeParse({
    paymentId: formData.get("paymentId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return { error: "Invalid void data" };

  const supabase = await createClient();
  const user = await requireSessionUser();
  if (!["landlord", "super_admin"].includes(user.role ?? "")) {
    return { error: "Only landlords and super admins can void payments" };
  }

  const { data, error } = await supabase.rpc("void_payment", {
    p_payment_id: parsed.data.paymentId,
    p_reason: parsed.data.reason,
  });

  if (error) return { error: error.message };

  revalidatePath("/payments");
  return { success: true };
}
