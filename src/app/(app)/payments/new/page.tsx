import type { Metadata } from "next";
import { connection } from "next/server";

import { GenerateChargesForm } from "@/features/payments/components/generate-charges-form";
import { PaymentForm } from "@/features/payments/components/payment-form";
import { getTenancyOptions } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Record payment | RentLedger" };
export const instant = false;

export default async function RecordPaymentPage() {
  // This page has no private cache; keep the auth-backed query out of the prerender.
  await connection();
  const tenancies = await getTenancyOptions();

  return (
    <main className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Record payment</h1>
      {tenancies.length === 0 ? (
        <p className="text-sm text-zinc-600">Add a building, unit, tenant and tenancy first.</p>
      ) : (
        <PaymentForm tenancies={tenancies} />
      )}
      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold">Monthly charges</h2>
        <GenerateChargesForm />
      </section>
    </main>
  );
}
