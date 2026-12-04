import type { Metadata } from "next";
import { Suspense } from "react";

import { getTenants } from "@/features/tenants/queries";

export const metadata: Metadata = { title: "Tenants | RentLedger" };
export const instant = false;

async function TenantsContent() {
  "use cache: private";
  const tenants = await getTenants();

  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Tenants</h1>
      {tenants.length === 0 ? (
        <p className="text-sm text-zinc-600">No tenants yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-white">
          {tenants.map((tenant) => (
            <li key={tenant.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{tenant.full_name}</p>
                <p className="text-xs text-zinc-600">{tenant.unit_label ?? "No active unit"}</p>
              </div>
              <span className="text-sm text-zinc-600">{tenant.phone}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function TenantsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <TenantsContent />
    </Suspense>
  );
}
