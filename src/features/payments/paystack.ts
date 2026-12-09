/**
 * Paystack payment gateway integration.
 * Used for RentLedger subscription payments (separate from rental payments).
 * Supports card payments for platform subscriptions.
 */

export interface PaystackConfig {
  secretKey: string;
  publicKey: string;
  currency?: string;
}

export interface PaystackPlan {
  plan_code: string;
  name: string;
  amount: number; // in kobo (1 KES = 100 kobo)
  interval: "monthly" | "annually" | "weekly";
}

export interface InitializeTransactionResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface VerifyTransactionResponse {
  status: boolean;
  message: string;
  data: {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number; // in kobo
    currency: string;
    channel: string;
    paid_at: string;
    created_at: string;
    customer: {
      id: number;
      first_name: string;
      last_name: string;
      email: string;
    };
    metadata?: Record<string, unknown>;
  };
}

/**
 * Get Paystack configuration from environment variables.
 */
export function getPaystackConfig(): PaystackConfig | null {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const publicKey = process.env.PAYSTACK_PUBLIC_KEY;

  if (!secretKey || !publicKey) {
    return null;
  }

  return {
    secretKey,
    publicKey,
    currency: "KES",
  };
}

/**
 * Initialize a Paystack transaction.
 * Used for subscription payments.
 */
export async function initializeTransaction(
  config: PaystackConfig,
  params: {
    email: string;
    amount: number; // in KES
    metadata?: Record<string, unknown>;
    callback_url?: string;
  },
): Promise<InitializeTransactionResponse> {
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amount * 100, // Convert KES to kobo
      currency: config.currency ?? "KES",
      metadata: params.metadata,
      callback_url: params.callback_url,
    }),
  });

  return response.json();
}

/**
 * Verify a Paystack transaction.
 * Called after user completes payment.
 */
export async function verifyTransaction(
  config: PaystackConfig,
  reference: string,
): Promise<VerifyTransactionResponse> {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${config.secretKey}`,
      },
    },
  );

  return response.json();
}

/**
 * Create a subscription plan.
 * Used for defining rental tiers.
 */
export async function createPlan(
  config: PaystackConfig,
  params: {
    name: string;
    amount: number; // in KES per month
    interval: "monthly" | "annually" | "weekly";
  },
): Promise<{ status: boolean; data: PaystackPlan }> {
  const response = await fetch("https://api.paystack.co/plan", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: params.name,
      amount: params.amount * 100, // Convert KES to kobo
      interval: params.interval,
      currency: config.currency ?? "KES",
    }),
  });

  return response.json();
}
