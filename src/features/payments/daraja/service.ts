/**
 * Daraja M-Pesa STK Push service.
 * Multi-tenant: each organization has their own payment config.
 * Uses mock implementation when credentials are not configured.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { mockDaraja } from "./mock";
import type {
  DarajaCallback,
  DarajaConfig,
  PaymentProvider,
  StkPushResponse,
  StkQueryResponse,
  VerifiedPayment,
} from "./types";

type Supabase = SupabaseClient<Database>;

/**
 * Get the payment provider for a landlord.
 * Returns mock when credentials are not configured.
 */
export function getPaymentProvider(config: DarajaConfig | null): PaymentProvider {
  // Use mock when no config or not active
  if (!config || !config.isActive) {
    return mockDaraja;
  }

  // TODO: Return real DarajaProvider when implemented
  // For now, always use mock
  return mockDaraja;
}

/**
 * Initiate STK Push payment.
 */
export async function initiateStkPush(
  config: DarajaConfig | null,
  request: {
    amount: number;
    phoneNumber: string;
    accountReference: string;
    transactionDesc: string;
  },
): Promise<StkPushResponse> {
  const provider = getPaymentProvider(config);

  const shortcode = config?.shortcode ?? "174379"; // Default test shortcode

  return provider.initStkPush(config ?? ({} as DarajaConfig), {
    amount: request.amount,
    partyB: shortcode,
    phoneNumber: request.phoneNumber,
    accountReference: request.accountReference,
    transactionDesc: request.transactionDesc,
  });
}

/**
 * Query STK Push status.
 */
export async function queryStkStatus(
  config: DarajaConfig | null,
  checkoutRequestId: string,
): Promise<StkQueryResponse> {
  const provider = getPaymentProvider(config);
  return provider.queryStkStatus(config ?? ({} as DarajaConfig), checkoutRequestId);
}

/**
 * Verify a Daraja callback.
 */
export async function verifyCallback(
  config: DarajaConfig | null,
  callback: DarajaCallback,
): Promise<VerifiedPayment> {
  const provider = getPaymentProvider(config);
  return provider.verifyCallback(callback);
}

/**
 * Get payment config for a landlord.
 * Returns null if not configured (uses mock).
 */
export async function getPaymentConfig(
  supabase: Supabase,
  landlordId: string,
): Promise<DarajaConfig | null> {
  const { data } = await supabase
    .from("payment_configs")
    .select("*")
    .eq("landlord_id", landlordId)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return null;

  return {
    landlordId: data.landlord_id,
    provider: "daraja",
    shortcodeType: (data.shortcode_type ?? "paybill") as "paybill" | "till",
    shortcode: data.shortcode ?? "",
    consumerKey: data.consumer_key ?? "",
    consumerSecret: data.consumer_secret ?? "",
    passkey: data.passkey ?? "",
    callbackUrl: data.callback_url ?? "",
    isActive: data.is_active,
    verifiedAt: data.verified_at ?? undefined,
  };
}
