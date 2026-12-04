"use client";

import { useState } from "react";

import { formatKES } from "@/lib/money";

import type { UnitListItem } from "../queries";

type Filter = "all" | "paid" | "unpaid" | "partial" | "vacant";

const filters: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partial", label: "Partial" },
  { value: "vacant", label: "Vacant" },
];

export function UnitsList({ units }: { units: UnitListItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const visible = filter === "all" ? units : units.filter((unit) => unit.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter units">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${
              filter === item.value
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "bg-white text-zinc-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-zinc-600">No units match this filter.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-white">
          {visible.map((unit) => (
            <li key={unit.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{unit.label}</p>
                <p className="text-xs text-zinc-600">
                  {unit.tenant_name ?? "Vacant"} · {unit.status}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold">{formatKES(unit.rent_amount)}</p>
                {unit.balance > 0 && (
                  <p className="text-xs text-zinc-600">{formatKES(unit.balance)} owed</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
