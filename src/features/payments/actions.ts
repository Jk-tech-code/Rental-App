"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { generateChargesSchema, recordPaymentSchema, voidPaymentSchema } from "./schemas";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

function duplicateReference(error: { message?: string } | null): boolean {
  return !!error?.message?.includes("idx_payments_reference");
}

export async function recordPayment(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = recordPaymentSchema.safeParse({
    tenancy_id: formData.get("tenancy_id"),
    amount: Number(formData.get("amount")),
    method: formData.get("method"),
    reference: formData.get("reference") || null,
    paid_on: formData.get("paid_on"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  const supabase = await createClient();

  const { data: tenancy, error: tenancyError } = await supabase
    .from("tenancies")
    .select("landlord_id")
    .eq("id", parsed.data.tenancy_id)
    .single();
  if (tenancyError || !tenancy) return { error: "Tenancy not found" };

  const { error } = await supabase.from("payments").insert({
    landlord_id: tenancy.landlord_id,
    tenancy_id: parsed.data.tenancy_id,
    amount: parsed.data.amount,
    method: parsed.data.method,
    reference: parsed.data.reference,
    paid_on: parsed.data.paid_on,
    recorded_by: user.id,
  });

  if (error) {
    if (duplicateReference(error)) {
      return { error: "That M-Pesa reference has already been recorded" };
    }
    return { error: "Could not record payment" };
  }

  revalidatePath("/payments/new");
  revalidatePath("/dashboard");
  revalidatePath("/units");
  return { success: true };
}

export async function voidPayment(paymentId: string, reason: string): Promise<ActionState> {
  const parsed = voidPaymentSchema.safeParse({ payment_id: paymentId, reason });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can void a payment" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("void_payment", {
    p_payment_id: parsed.data.payment_id,
    p_reason: parsed.data.reason,
  });
  if (error) return { error: error.message || "Could not void payment" };

  revalidatePath("/payments/new");
  revalidatePath("/dashboard");
  revalidatePath("/units");
  return { success: true };
}

export async function generateCharges(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = generateChargesSchema.safeParse({ period: formData.get("period") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can generate charges" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0] ?? null;
  const { error } = await supabase.rpc("generate_monthly_charges", {
    p_period: parsed.data.period,
    p_landlord_id: landlordId,
  });
  if (error) return { error: error.message || "Could not generate charges" };

  revalidatePath("/dashboard");
  revalidatePath("/units");
  return { success: true };
}
