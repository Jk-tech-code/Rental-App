import type { Metadata } from "next";

import { BulkImportForm } from "@/features/bulk/components/bulk-import-form";

export const metadata: Metadata = { title: "Bulk import | RentLedger" };

export default function BulkImportPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Bulk import</h1>
      <p className="text-sm text-zinc-600">
        Import units, tenants and tenancies from a CSV file. Each row creates a unit, a tenant and
        an active tenancy in one transaction. Existing units with the same label are reused.
      </p>
      <div className="rounded-lg border bg-white p-5">
        <BulkImportForm />
      </div>
    </main>
  );
}
