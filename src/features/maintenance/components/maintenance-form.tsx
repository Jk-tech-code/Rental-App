"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createMaintenanceRequest } from "@/features/maintenance/actions";
import type { ActionState } from "@/features/auth/action-state";

export function MaintenanceForm() {
  const [state, setState] = useState<ActionState>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await createMaintenanceRequest(state, formData);
      setState(result);
    });
  };

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" placeholder="e.g., Leaking faucet in Unit 3" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          name="description"
          rows={3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          placeholder="Describe the issue..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <select
            id="priority"
            name="priority"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            defaultValue="medium"
            required
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="estimated_cost">Estimated Cost (KES)</Label>
          <Input
            id="estimated_cost"
            name="estimated_cost"
            type="number"
            min="0"
            step="1"
            placeholder="Optional"
          />
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-green-600">{state.message}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating..." : "Create Request"}
      </Button>
    </form>
  );
}
