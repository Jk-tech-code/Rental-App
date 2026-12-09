"use server";

import { revalidatePath } from "next/cache";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { getPaystackConfig, initializeTransaction } from "@/features/payments/paystack";
import { PLANS } from "./schemas";

/**
 * Get current subscription for a landlord.
 */
export async function getCurrentSubscription() {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return null;

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("landlord_id", landlordId)
    .eq("status", "active")
    .maybeSingle();

  return data;
}

/**
 * Get available subscription plans.
 */
export async function getAvailablePlans() {
  return PLANS;
}

/**
 * Initiate subscription payment via Paystack.
 */
export async function initiateSubscription(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const planCode = formData.get("plan_code") as string;
  const plan = PLANS.find((p) => p.code === planCode);

  if (!plan) {
    return { error: "Invalid plan selected" };
  }

  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { error: "No landlord account found" };
  }

  const config = getPaystackConfig();
  if (!config) {
    return { error: "Payment gateway not configured. Contact support." };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  try {
    const response = await initializeTransaction(config, {
      email: user.email ?? "",
      amount: plan.amount,
      metadata: {
        landlord_id: landlordId,
        plan_code: plan.code,
        plan_name: plan.name,
      },
      callback_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/settings/billing`,
    });

    if (!response.status) {
      return { error: response.message || "Failed to initialize payment" };
    }

    // Store pending subscription
    await supabase.from("subscriptions").upsert({
      landlord_id: landlordId,
      plan_code: plan.code,
      status: "pending",
      paystack_reference: response.data.reference,
    });

    revalidatePath("/settings/billing");

    return {
      success: true,
      message: "Redirecting to payment...",
      paymentUrl: response.data.authorization_url,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Payment initialization failed",
    };
  }
}

/**
 * Handle Paystack callback (verify payment).
 */
export async function handleSubscriptionCallback(reference: string): Promise<ActionState> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { error: "No landlord account found" };
  }

  const config = getPaystackConfig();
  if (!config) {
    return { error: "Payment gateway not configured" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  try {
    const { verifyTransaction } = await import("@/features/payments/paystack");
    const verification = await verifyTransaction(config, reference);

    if (!verification.status || verification.data.status !== "success") {
      return { error: "Payment verification failed" };
    }

    // Update subscription status
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("landlord_id", landlordId)
      .eq("paystack_reference", reference)
      .maybeSingle();

    if (subscription) {
      const now = new Date();
      const periodEnd = new Date(now);
      periodEnd.setMonth(periodEnd.getMonth() + 1);

      await supabase
        .from("subscriptions")
        .update({
          status: "active",
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
        })
        .eq("id", subscription.id);
    }

    // Verification runs during page render, so no revalidatePath here —
    // the page re-fetches the subscription right after this call.
    return { success: true, message: "Subscription activated!" };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Verification failed",
    };
  }
}
