import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireSessionUser } from "@/lib/auth";
import { formatKES } from "@/lib/money";

import { ExportButton } from "@/features/exports/components/export-button";
import { VoidPaymentButton } from "@/features/payments/components/void-payment-button";
import { getArrears, getRecentPayments } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Payments | RentLedger" };
export const instant = false;

async function PaymentsContent() {
  "use cache: private";
  const today = new Date().toISOString().slice(0, 10);
  const period = today.slice(0, 7) + "-01";
  const user = await requireSessionUser();
  const [arrears, payments] = await Promise.all([getArrears(period, today), getRecentPayments()]);
  const canVoid = user.role === "landlord" || user.role === "super_admin";

  return (
    <main className="mx-auto max-w-2xl space-y-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Payments</h1>
        <div className="flex items-center gap-2">
          <ExportButton type="payments" label="Export Excel" />
          <Link
            href="/payments/new"
            className="min-h-11 rounded-md bg-zinc-900 px-4 py-2 text-sm text-white"
          >
            Record payment
          </Link>
        </div>
      </header>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Owing most</h2>
        {arrears.length === 0 ? (
          <p className="text-sm text-zinc-600">No arrears for this month.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-white">
            {arrears.map((item) => (
              <li key={item.tenancy_id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{item.tenant_name}</p>
                  <p className="text-xs text-zinc-600">
                    {item.unit_label} · {item.days_late} days late · {item.status}
                  </p>
                </div>
                <span className="font-semibold">{formatKES(item.balance)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent payments</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-zinc-600">No payments recorded yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-white">
            {payments.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">
                    {payment.tenant_name} · {payment.unit_label}
                  </p>
                  <p className="text-xs text-zinc-600">
                    {payment.method} · {payment.paid_on}
                    {payment.reference ? ` · ${payment.reference}` : ""}
                    {payment.voided_at ? " · VOIDED" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatKES(payment.amount)}</span>
                  {canVoid && !payment.voided_at && <VoidPaymentButton paymentId={payment.id} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <PaymentsContent />
    </Suspense>
  );
}
