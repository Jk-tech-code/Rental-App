import type { Metadata } from "next";
import { Suspense } from "react";

import { RentIncreaseForm } from "@/features/rent-increases/components/rent-increase-form";
import { RentIncreaseList } from "@/features/rent-increases/components/rent-increase-list";

export const metadata: Metadata = {
  title: "Rent Increases",
};

export default function RentIncreasesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Rent Increases</h1>
        <p className="text-muted-foreground">Track rent increase history</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-lg font-semibold">Record Increase</h2>
          <Suspense fallback={<div>Loading...</div>}>
            <RentIncreaseForm tenancyId="" currentRent={0} />
          </Suspense>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold">History</h2>
          <Suspense fallback={<div>Loading...</div>}>
            <RentIncreaseList />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
