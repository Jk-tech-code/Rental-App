import type { Metadata } from "next";
import { Suspense } from "react";

import { YearlyReport } from "@/features/reports/components/yearly-report";

export const metadata: Metadata = {
  title: "Yearly Report",
};

export default function YearlyReportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Yearly Report</h1>
        <p className="text-muted-foreground">Annual financial summary</p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <YearlyReport />
      </Suspense>
    </div>
  );
}
