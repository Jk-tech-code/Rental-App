"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { initialActionState } from "@/features/auth/action-state";
import { updateSmsSettings } from "../actions";
import type { SmsSettingsRow } from "../queries";

export function SmsSettingsForm({ settings }: { settings: SmsSettingsRow | null }) {
  const [state, action, pending] = useActionState(updateSmsSettings, initialActionState);

  return (
    <form action={action} className="space-y-4" noValidate>
      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={settings?.enabled ?? false}
          className="h-5 w-5"
        />
        Enable rent reminders
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="days_before">Days before due</Label>
          <Input
            id="days_before"
            name="days_before"
            type="number"
            min={0}
            max={30}
            defaultValue={settings?.days_before ?? 3}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days_after">Days after due</Label>
          <Input
            id="days_after"
            name="days_after"
            type="number"
            min={0}
            max={30}
            defaultValue={settings?.days_after ?? 5}
            className="min-h-11"
          />
        </div>
      </div>

      {(
        [
          ["template_before", "Before due", settings?.template_before],
          ["template_due", "Due today", settings?.template_due],
          ["template_after", "After due", settings?.template_after],
        ] as const
      ).map(([name, label, value]) => (
        <div key={name} className="space-y-2">
          <Label htmlFor={name}>{label}</Label>
          <Input id={name} name={name} defaultValue={value} className="min-h-11" />
          <p className="text-xs text-zinc-600">
            Placeholders: {"{tenant}"}, {"{unit}"}, {"{amount}"}, {"{due_date}"}
          </p>
          {state.fieldErrors?.[name] && (
            <p className="text-sm text-red-600">{state.fieldErrors[name]?.[0]}</p>
          )}
        </div>
      ))}

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.success && <p className="text-sm text-green-700">Settings saved.</p>}

      <Button type="submit" disabled={pending} className="min-h-11">
        {pending ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
