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

import { generateStatement } from "../actions";

interface StatementFormProps {
  initialPeriod: string;
}

export function StatementForm({ initialPeriod }: StatementFormProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [buildingId, setBuildingId] = useState<string>("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      formData.set("buildingId", buildingId);
      const result = await generateStatement({}, formData);
      if (result.success && result.pdfs) {
        // Download each PDF
        for (const pdf of result.pdfs) {
          const blob = new Blob([Uint8Array.from(atob(pdf.pdf), (c) => c.charCodeAt(0))], {
            type: "application/pdf",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `statement-${pdf.buildingName}-${initialPeriod}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      } else {
        setError(result.error ?? "Could not generate statement");
      }
    } catch {
      setError("Could not generate statement");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex items-center gap-3" noValidate>
      <input type="hidden" name="period" value={initialPeriod} />
      <div className="flex items-center gap-2">
        <Label htmlFor="buildingId" className="text-sm">
          Building
        </Label>
        <Select value={buildingId} onValueChange={setBuildingId}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All buildings" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All buildings</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={pending} className="min-w-[120px]">
        {pending ? "Generating..." : "Download PDF"}
      </Button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </form>
  );
}
