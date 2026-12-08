import type { Metadata } from "next";
import { Suspense } from "react";

import { StatementForm } from "@/features/statements/components/statement-form";
import { MriForm } from "@/features/statements/components/mri-form";
import { listStatementPeriods } from "@/features/statements/actions";

export const metadata: Metadata = { title: "Reports | RentLedger" };

async function ReportsContent() {
  const periods = await listStatementPeriods();

  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">Reports</h1>

      <section className="rounded-lg border bg-white p-5" aria-labelledby="periods-heading">
        <h2 id="periods-heading" className="mb-4 text-lg font-semibold">
          Monthly Statements
        </h2>
        {periods.length === 0 ? (
          <p className="text-sm text-zinc-600">
            No rent charges recorded yet. Generate charges first.
          </p>
        ) : (
          <div className="space-y-2">
            {periods.map((p) => (
              <div
                key={p.period}
                className="flex items-center justify-between rounded-md border bg-white p-4"
              >
                <div>
                  <p className="font-medium">
                    {new Date(p.period + "-01").toLocaleDateString("en-KE", {
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-xs text-zinc-600">
                    {p.buildingCount} building{p.buildingCount !== 1 ? "s" : ""} with rent charges
                  </p>
                </div>
                <StatementForm initialPeriod={p.period} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border bg-white p-5" aria-labelledby="mri-heading">
        <h2 id="mri-heading" className="mb-4 text-lg font-semibold">
          Monthly Rental Income (MRI) Summary
        </h2>
        <p className="mb-4 text-sm text-zinc-600">
          Computes 7.5% tax on gross rent collected. Filing deadline is the 20th of the following
          month. This is a helper, not tax advice.
        </p>
        <MriForm />
      </section>
    </main>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <ReportsContent />
    </Suspense>
  );
}
