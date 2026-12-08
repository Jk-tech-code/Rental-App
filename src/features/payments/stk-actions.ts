"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { getPaymentConfig, initiateStkPush } from "./daraja/service";

const stkPushSchema = z.object({
  tenancy_id: z.uuid(),
  amount: z.number().int().positive("Amount must be greater than zero"),
  phone: z.string().regex(/^254[17]\d{8}$/, "Enter a valid Kenyan phone number (254XXXXXXXXX)"),
});

export async function initiateStkPushPayment(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = stkPushSchema.safeParse({
    tenancy_id: formData.get("tenancy_id"),
    amount: Number(formData.get("amount")),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>,
    };
  }

  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  // Verify tenancy exists and belongs to this landlord
  const { data: tenancy, error: tenancyError } = await supabase
    .from("tenancies")
    .select("id, landlord_id, unit:units(label)")
    .eq("id", parsed.data.tenancy_id)
    .eq("landlord_id", landlordId)
    .single();

  if (tenancyError || !tenancy) {
    return { error: "Tenancy not found" };
  }

  // Get payment config (uses mock if not configured)
  const config = await getPaymentConfig(supabase, landlordId);

  try {
    const response = await initiateStkPush(config, {
      amount: parsed.data.amount,
      phoneNumber: parsed.data.phone,
      accountReference: parsed.data.tenancy_id,
      transactionDesc: `Rent payment for unit ${tenancy.unit?.label ?? "unknown"}`,
    });

    // Store pending payment record
    await supabase.from("payments").insert({
      landlord_id: landlordId,
      tenancy_id: parsed.data.tenancy_id,
      amount: parsed.data.amount,
      method: "mpesa",
      reference: response.CheckoutRequestID,
      paid_on: new Date().toISOString().split("T")[0],
      recorded_by: user.id,
      // Note: voided_at stays null; payment is pending until callback confirms
    });

    revalidatePath("/payments/new");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: `STK Push sent to ${parsed.data.phone}. Check your phone to complete payment.`,
      stkRequestId: response.CheckoutRequestID,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to initiate payment",
    };
  }
}
