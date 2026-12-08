"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordExpense } from "@/features/expenses/actions";
import type { ActionState } from "@/features/auth/action-state";

export function ExpenseForm() {
  const [state, setState] = useState<ActionState>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await recordExpense(state, formData);
      setState(result);
    });
  };

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <select
          id="category"
          name="category"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          required
        >
          <option value="maintenance">Maintenance</option>
          <option value="repair">Repair</option>
          <option value="utility">Utility</option>
          <option value="insurance">Insurance</option>
          <option value="tax">Tax</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          name="description"
          placeholder="e.g., Plumbing repair in Unit 3"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount (KES)</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            min="1"
            step="1"
            placeholder="5000"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="incurred_on">Date</Label>
          <Input id="incurred_on" name="incurred_on" type="date" required />
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-green-600">{state.message}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Recording..." : "Record Expense"}
      </Button>
    </form>
  );
}
