"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRentIncrease } from "@/features/rent-increases/actions";
import type { ActionState } from "@/features/auth/action-state";

interface RentIncreaseFormProps {
  tenancyId: string;
  currentRent: number;
}

export function RentIncreaseForm({ tenancyId, currentRent }: RentIncreaseFormProps) {
  const [state, setState] = useState<ActionState>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await createRentIncrease(state, formData);
      setState(result);
    });
  };

  return (
    <form action={handleSubmit} className="space-y-4">
      <input type="hidden" name="tenancy_id" value={tenancyId} />

      <div className="rounded-lg bg-muted p-3">
        <div className="text-sm text-muted-foreground">Current Rent</div>
        <div className="text-lg font-semibold">KES {currentRent.toLocaleString()}</div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="new_amount">New Rent Amount (KES)</Label>
        <Input
          id="new_amount"
          name="new_amount"
          type="number"
          min={currentRent + 1}
          step="1"
          placeholder={`${currentRent + 1000}`}
          required
        />
        <p className="text-xs text-muted-foreground">
          Must be greater than current rent (KES {currentRent.toLocaleString()})
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="effective_date">Effective Date</Label>
          <Input id="effective_date" name="effective_date" type="date" required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notice_date">Notice Date</Label>
          <Input id="notice_date" name="notice_date" type="date" required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reason">Reason (optional)</Label>
        <Input id="reason" name="reason" placeholder="e.g., Market adjustment" />
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-green-600">{state.message}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Recording..." : "Record Rent Increase"}
      </Button>
    </form>
  );
}
