"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { generateMri } from "../actions";

export function MriForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    grossRent: number;
    taxAmount: number;
    taxRate: number;
    period: string;
    filingDeadline: string;
    disclaimer: string;
  } | null>(null);
  const [period, setPeriod] = useState<string>("");
  const [buildingId, setBuildingId] = useState<string>("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      formData.set("buildingId", buildingId);
      const result = await generateMri({}, formData);
      if (result.success && result.mri) {
        setResult(result.mri);
      } else {
        setError(result.error ?? "Could not generate MRI summary");
      }
    } catch {
      setError("Could not generate MRI summary");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="space-y-1 flex-1 min-w-[200px]">
          <Label htmlFor="period">Period</Label>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger>
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              {(() => {
                // Generate last 12 months
                const periods: string[] = [];
                const now = new Date();
                for (let i = 0; i < 12; i++) {
                  const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                  periods.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
                }
                return periods.map((p) => (
                  <SelectItem key={p} value={p}>
                    {new Date(p + "-01").toLocaleDateString("en-KE", {
                      month: "long",
                      year: "numeric",
                    })}
                  </SelectItem>
                ));
              })()}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1 flex-1 min-w-[200px]">
          <Label htmlFor="buildingId">Building (optional)</Label>
          <Select value={buildingId} onValueChange={setBuildingId}>
            <SelectTrigger>
              <SelectValue placeholder="All buildings" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All buildings</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button type="submit" disabled={pending} className="min-w-[180px]">
        {pending ? "Generating..." : "Generate MRI Summary"}
      </Button>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="rounded-lg border bg-white p-5 space-y-3">
          <h3 className="font-semibold">MRI Summary for {result.period}</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-zinc-600">Gross Rent Collected</dt>
            <dd className="font-medium">KES {result.grossRent.toLocaleString("en-KE")}</dd>
            <dt className="text-zinc-600">Tax Rate</dt>
            <dd className="font-medium">{(result.taxRate * 100).toFixed(1)}%</dd>
            <dt className="text-zinc-600">Tax Amount</dt>
            <dd className="font-medium text-red-600">
              KES {result.taxAmount.toLocaleString("en-KE")}
            </dd>
            <dt className="text-zinc-600">Filing Deadline</dt>
            <dd className="font-medium">{result.filingDeadline}</dd>
          </dl>
          <p className="text-xs text-zinc-600 italic">{result.disclaimer}</p>
        </div>
      )}
    </form>
  );
}
