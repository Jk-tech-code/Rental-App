import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reports | RentLedger" };

export default function ReportsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-2xl font-semibold">Reports</h1>
      <p className="text-sm text-zinc-600">
        Monthly PDF statements and the MRI summary arrive in Phase 7.
      </p>
    </main>
  );
}
