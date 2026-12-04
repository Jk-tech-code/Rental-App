"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { initialActionState } from "@/features/auth/action-state";
import { recordPayment } from "../actions";
import type { TenancyOption } from "../queries";

export function PaymentForm({ tenancies }: { tenancies: TenancyOption[] }) {
  const [state, action, pending] = useActionState(recordPayment, initialActionState);

  return (
    <form action={action} className="space-y-3" noValidate>
      <div className="space-y-2">
        <Label htmlFor="tenancy_id">Unit / Tenant</Label>
        <select
          id="tenancy_id"
          name="tenancy_id"
          required
          className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select a tenancy</option>
          {tenancies.map((tenancy) => (
            <option key={tenancy.id} value={tenancy.id}>
              {tenancy.label} — {tenancy.tenant_name} (KES {tenancy.rent_amount.toLocaleString()})
            </option>
          ))}
        </select>
        {state.fieldErrors?.tenancy_id && (
          <p className="text-sm text-red-600">{state.fieldErrors.tenancy_id[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount (KES)</Label>
        <Input id="amount" name="amount" type="number" min="1" required className="min-h-11" />
        {state.fieldErrors?.amount && (
          <p className="text-sm text-red-600">{state.fieldErrors.amount[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="method">Method</Label>
        <select
          id="method"
          name="method"
          required
          defaultValue="mpesa"
          className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="mpesa">M-Pesa</option>
          <option value="cash">Cash</option>
          <option value="bank">Bank</option>
        </select>
        {state.fieldErrors?.method && (
          <p className="text-sm text-red-600">{state.fieldErrors.method[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="reference">Reference (M-Pesa code, optional)</Label>
        <Input id="reference" name="reference" className="min-h-11" />
        {state.fieldErrors?.reference && (
          <p className="text-sm text-red-600">{state.fieldErrors.reference[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="paid_on">Paid on</Label>
        <Input
          id="paid_on"
          name="paid_on"
          type="date"
          required
          defaultValue={new Date().toISOString().slice(0, 10)}
          className="min-h-11"
        />
        {state.fieldErrors?.paid_on && (
          <p className="text-sm text-red-600">{state.fieldErrors.paid_on[0]}</p>
        )}
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.success && <p className="text-sm text-green-700">Payment recorded.</p>}

      <Button type="submit" disabled={pending} className="w-full min-h-11">
        {pending ? "Recording..." : "Record payment"}
      </Button>
    </form>
  );
}
