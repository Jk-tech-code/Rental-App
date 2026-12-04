"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { initialActionState } from "@/features/auth/action-state";
import { generateCharges } from "@/features/charges/actions";

export function GenerateChargesForm() {
  const [state, action, pending] = useActionState(generateCharges, initialActionState);
  const firstOfMonth = new Date().toISOString().slice(0, 7) + "-01";

  return (
    <form action={action} className="space-y-3" noValidate>
      <div className="space-y-2">
        <Label htmlFor="period">Month (first day)</Label>
        <Input
          id="period"
          name="period"
          type="date"
          required
          defaultValue={firstOfMonth}
          className="min-h-11"
        />
        {state.fieldErrors?.period && (
          <p className="text-sm text-red-600">{state.fieldErrors.period[0]}</p>
        )}
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.success && <p className="text-sm text-green-700">Charges generated.</p>}
      <Button type="submit" disabled={pending} className="min-h-11">
        {pending ? "Generating..." : "Generate monthly rent charges"}
      </Button>
    </form>
  );
}
