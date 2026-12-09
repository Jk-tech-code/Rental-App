"use client";

import { useState, useTransition } from "react";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ExportButtonProps {
  type: "payments" | "expenses" | "balances";
  label: string;
}

export function ExportButton({ type, label }: ExportButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleExport = () => {
    startTransition(async () => {
      setError(null);

      try {
        let result;
        switch (type) {
          case "payments":
            const { exportPayments } = await import("@/features/exports/actions");
            result = await exportPayments();
            break;
          case "expenses":
            const { exportExpenses } = await import("@/features/exports/actions");
            result = await exportExpenses();
            break;
          case "balances":
            const { exportBalances } = await import("@/features/exports/actions");
            result = await exportBalances();
            break;
          default:
            throw new Error("Invalid export type");
        }

        if (!result.success || !result.data) {
          setError(result.error ?? "Export failed");
          return;
        }

        // Convert base64 to blob and download
        const byteCharacters = atob(result.data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${type}_${new Date().toISOString().split("T")[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Export failed");
      }
    });
  };

  return (
    <div className="inline-block">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleExport}
        disabled={isPending}
        className="gap-2"
      >
        <Download className="h-4 w-4" />
        {isPending ? "Exporting..." : label}
      </Button>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
