"use server";

import { revalidatePath } from "next/cache";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { getPaymentConfig, queryStkStatus } from "./daraja/service";

/**
 * Check the status of an STK Push payment.
 * Called from the client to poll for payment confirmation.
 */
export async function checkPaymentStatus(paymentId: string): Promise<ActionState> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  // Get the pending payment
  const { data: payment, error: paymentError } = await supabase
    .from("payments")
    .select("id, reference, amount, tenancy_id")
    .eq("id", paymentId)
    .eq("landlord_id", landlordId)
    .is("voided_at", null)
    .single();

  if (paymentError || !payment || !payment.reference) {
    return { error: "Payment not found" };
  }

  // Get payment config
  const config = await getPaymentConfig(supabase, landlordId);

  try {
    const status = await queryStkStatus(config, payment.reference);

    if (status.ResultCode === 0) {
      // Payment successful
      const mpesaReceipt = status.CallbackMetadata?.Item.find(
        (i: { Name: string; Value?: string | number }) => i.Name === "MpesaReceiptNumber",
      )?.Value;

      // Update payment with receipt
      if (mpesaReceipt) {
        await supabase
          .from("payments")
          .update({ reference: String(mpesaReceipt) })
          .eq("id", payment.id);
      }

      revalidatePath("/payments");
      revalidatePath("/dashboard");

      return {
        success: true,
        message: "Payment confirmed!",
      };
    } else if (status.ResultCode === 1032) {
      // Request cancelled by user
      await supabase
        .from("payments")
        .update({
          voided_at: new Date().toISOString(),
          voided_by: null,
          void_reason: "Payment cancelled by user",
        })
        .eq("id", payment.id);

      return { error: "Payment was cancelled" };
    } else {
      return { error: status.ResultDesc || "Payment pending" };
    }
  } catch {
    return { error: "Could not check payment status" };
  }
}
