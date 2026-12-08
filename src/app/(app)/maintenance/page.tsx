import type { Metadata } from "next";
import { Suspense } from "react";

import { MaintenanceForm } from "@/features/maintenance/components/maintenance-form";
import { MaintenanceList } from "@/features/maintenance/components/maintenance-list";

export const metadata: Metadata = {
  title: "Maintenance",
};

export default function MaintenancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Maintenance</h1>
        <p className="text-muted-foreground">Track and manage maintenance requests</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-lg font-semibold">New Request</h2>
          <Suspense fallback={<div>Loading...</div>}>
            <MaintenanceForm />
          </Suspense>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold">Open Requests</h2>
          <Suspense fallback={<div>Loading...</div>}>
            <MaintenanceList />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
