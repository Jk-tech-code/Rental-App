import type { Metadata } from "next";
import { Suspense } from "react";

import { ExportButton } from "@/features/exports/components/export-button";
import { ExpenseForm } from "@/features/expenses/components/expense-form";
import { ExpenseList } from "@/features/expenses/components/expense-list";

export const metadata: Metadata = {
  title: "Expenses",
};

export default function ExpensesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">Track property expenses and costs</p>
        </div>
        <ExportButton type="expenses" label="Export Excel" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-lg font-semibold">Record Expense</h2>
          <Suspense fallback={<div>Loading...</div>}>
            <ExpenseForm />
          </Suspense>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold">Recent Expenses</h2>
          <Suspense fallback={<div>Loading...</div>}>
            <ExpenseList />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
