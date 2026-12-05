"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { initialActionState } from "@/features/auth/action-state";
import { importBulkRows, type ImportResult } from "../actions";

export function BulkImportForm() {
  const [state, action, pending] = useActionState<ImportResult, FormData>(
    importBulkRows,
    initialActionState,
  );

  return (
    <form action={action} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="csv-file">CSV file</Label>
        <Input
          id="csv-file"
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          className="min-h-11"
        />
        <p className="text-xs text-zinc-600">
          Columns: building, unit_label, unit_type, default_rent, tenant_name, phone, start_date,
          rent_amount, due_day
        </p>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.errors && state.errors.length > 0 && (
        <ul className="space-y-1 text-sm text-red-600" aria-label="Row errors">
          {state.errors.map((rowError) => (
            <li key={rowError.row}>
              Row {rowError.row}: {rowError.messages.join("; ")}
            </li>
          ))}
        </ul>
      )}
      {state.success && (
        <p className="text-sm text-green-700" role="status">
          Imported {state.created} tenancies.
        </p>
      )}

      <Button type="submit" disabled={pending} className="min-h-11">
        {pending ? "Importing..." : "Import CSV"}
      </Button>
    </form>
  );
}
