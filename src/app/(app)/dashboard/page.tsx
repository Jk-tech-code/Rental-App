import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";

import { formatKES } from "@/lib/money";
import { ExportButton } from "@/features/exports/components/export-button";
import { getDashboardSummary, getOwingMost, getUnitsList } from "@/features/dashboard/queries";

export const metadata: Metadata = { title: "Dashboard | RentLedger" };
export const instant = false;

async function DashboardContent() {
  "use cache: private";
  const today = new Date().toISOString().slice(0, 10);
  const period = `${today.slice(0, 7)}-01`;
  const [summary, units, owing] = await Promise.all([
    getDashboardSummary(period),
    getUnitsList(period),
    getOwingMost(period, today),
  ]);

  const percent =
    summary.expected > 0
      ? Math.min(100, Math.round((summary.collected / summary.expected) * 100))
      : 0;
  const count = (status: string) => units.filter((unit) => unit.status === status).length;

  return (
    <main className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <ExportButton type="balances" label="Export Balances" />
      </div>

      <section className="rounded-xl border bg-white p-5" aria-label="Rent collected this month">
        <p className="text-sm text-zinc-600">Rent collected this month</p>
        <p className="mt-1 text-2xl font-semibold">{formatKES(summary.collected)}</p>
        <p className="text-sm text-zinc-600">of {formatKES(summary.expected)} expected</p>
        <div
          className="mt-3 h-3 w-full overflow-hidden rounded-full bg-zinc-100"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Rent collection progress"
        >
          <div className="h-full rounded-full bg-zinc-900" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-xs text-zinc-600">
          {percent}% collected · {formatKES(summary.arrears)} arrears
        </p>
      </section>

      <section aria-label="Unit status counts">
        <h2 className="mb-3 text-lg font-semibold">Units</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Paid", count("paid")],
            ["Part-paid", count("partial")],
            ["Owing", count("unpaid")],
            ["Vacant", count("vacant")],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border bg-white p-4">
              <dt className="text-xs text-zinc-600">{label}</dt>
              <dd className="mt-1 text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <Link href="/units" className="mt-3 inline-block text-sm underline">
          View units
        </Link>
      </section>

      <section aria-label="Owing most">
        <h2 className="mb-3 text-lg font-semibold">Owing most</h2>
        {owing.length === 0 ? (
          <p className="text-sm text-zinc-600">No arrears this month.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-white">
            {owing.map((item, index) => (
              <li
                key={`${item.tenant_name}-${item.unit_label}-${index}`}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium">{item.tenant_name}</p>
                  <p className="text-xs text-zinc-600">
                    {item.unit_label} · {item.days_late} days late
                  </p>
                </div>
                <span className="font-semibold">{formatKES(item.balance)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <DashboardContent />
    </Suspense>
  );
}
