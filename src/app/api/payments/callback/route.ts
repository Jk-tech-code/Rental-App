import { NextResponse } from "next/server";

import { verifyCallback } from "@/features/payments/daraja/service";
import { createClient } from "@/lib/supabase/server";

/**
 * Daraja STK Push callback handler.
 * Receives payment confirmation from M-Pesa.
 * Uses service role for bypassing RLS (callback comes from Daraja, not user).
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate callback structure
    if (!body?.Body?.stkCallback) {
      return NextResponse.json({ error: "Invalid callback format" }, { status: 400 });
    }

    const stkCallback = body.Body.stkCallback;
    const checkoutRequestId = stkCallback.CheckoutRequestID;

    // Find the pending payment by checkout request ID
    const supabase = await createClient();

    const { data: pendingPayment } = await supabase
      .from("payments")
      .select("id, landlord_id, tenancy_id, amount")
      .eq("reference", checkoutRequestId)
      .is("voided_at", null)
      .maybeSingle();

    if (!pendingPayment) {
      // No pending payment found; still return 200 to acknowledge receipt
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    // Get payment config for this landlord
    const { data: configData } = await supabase
      .from("payment_configs")
      .select("*")
      .eq("landlord_id", pendingPayment.landlord_id)
      .maybeSingle();

    // Map Supabase row to DarajaConfig
    const config = configData
      ? {
          landlordId: configData.landlord_id,
          provider: "daraja" as const,
          shortcodeType: (configData.shortcode_type ?? "paybill") as "paybill" | "till",
          shortcode: configData.shortcode ?? "",
          consumerKey: configData.consumer_key ?? "",
          consumerSecret: configData.consumer_secret ?? "",
          passkey: configData.passkey ?? "",
          callbackUrl: configData.callback_url ?? "",
          isActive: configData.is_active,
          verifiedAt: configData.verified_at ?? undefined,
        }
      : null;

    // Verify the callback
    try {
      const verified = await verifyCallback(config, body);

      if (verified.resultCode === 0) {
        // Payment successful
        // Update payment with M-Pesa receipt number
        await supabase
          .from("payments")
          .update({
            reference: verified.mpesaReceiptNumber,
            // Note: payments are immutable; we only update reference before it's finalized
          })
          .eq("id", pendingPayment.id);

        // Create audit log entry
        await supabase.from("audit_log").insert({
          landlord_id: pendingPayment.landlord_id,
          actor_id: null, // System action
          action: "payment_received",
          entity: "payments",
          entity_id: pendingPayment.id,
          after: {
            amount: verified.amount,
            mpesa_receipt: verified.mpesaReceiptNumber,
            phone: verified.phoneNumber,
          },
        });
      } else {
        // Payment failed; mark as void with reason
        await supabase
          .from("payments")
          .update({
            voided_at: new Date().toISOString(),
            voided_by: null,
            void_reason: `Payment failed: ${verified.resultDesc}`,
          })
          .eq("id", pendingPayment.id);
      }
    } catch {
      // Callback verification failed; log but don't fail the response
      console.error("Failed to verify Daraja callback");
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch {
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
