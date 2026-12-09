import type { Metadata } from "next";
import { Suspense } from "react";

import { BillingPlans } from "@/features/subscriptions/components/billing-plans";
import {
  getCurrentSubscription,
  handleSubscriptionCallback,
} from "@/features/subscriptions/actions";

export const metadata: Metadata = { title: "Billing | RentLedger" };

async function BillingContent({ reference }: { reference: string | null }) {
  let statusMessage: string | null = null;
  let statusError: string | null = null;

  if (reference) {
    const result = await handleSubscriptionCallback(reference);
    statusMessage = result.message ?? null;
    statusError = result.error ?? null;
  }

  const subscription = await getCurrentSubscription();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Billing</h1>
        <p className="text-muted-foreground">
          {subscription
            ? `Current plan: ${subscription.plan_code} (${subscription.status})`
            : "No active subscription. Choose a plan below."}
        </p>
      </div>

      {statusError && (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{statusError}</p>
      )}
      {statusMessage && (
        <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">{statusMessage}</p>
      )}

      <BillingPlans currentPlan={subscription?.plan_code ?? null} />
    </div>
  );
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const params = await searchParams;
  const reference = params.reference ?? params.trxref ?? null;

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <BillingContent reference={reference} />
    </Suspense>
  );
}
