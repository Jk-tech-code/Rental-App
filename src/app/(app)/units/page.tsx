import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { UnitsList } from "@/features/dashboard/components/units-list";
import { getUnitsList } from "@/features/dashboard/queries";

export const metadata: Metadata = { title: "Units | RentLedger" };
export const instant = false;

async function UnitsContent() {
  "use cache: private";
  const today = new Date().toISOString().slice(0, 10);
  const period = `${today.slice(0, 7)}-01`;
  const units = await getUnitsList(period);

  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Units</h1>
        <Link href="/bulk" className="text-sm underline">
          Bulk import
        </Link>
      </div>
      <UnitsList units={units} />
    </main>
  );
}

export default function UnitsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <UnitsContent />
    </Suspense>
  );
}
