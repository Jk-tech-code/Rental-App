"use client";

import { useState, useTransition } from "react";

import { updateTenantSmsPref } from "../actions";

export function TenantPrefToggle({
  tenancyId,
  initialEnabled,
}: {
  tenancyId: string;
  initialEnabled: boolean;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    startTransition(async () => {
      const result = await updateTenantSmsPref(tenancyId, next);
      if (result.error) {
        setError(result.error);
        setEnabled(!next);
      } else {
        setError(null);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={enabled}
        aria-label={enabled ? "Disable SMS reminders" : "Enable SMS reminders"}
        className={`min-h-11 rounded-full border px-4 text-sm ${
          enabled ? "border-zinc-900 bg-zinc-900 text-white" : "bg-white text-zinc-700"
        }`}
      >
        {enabled ? "On" : "Off"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
