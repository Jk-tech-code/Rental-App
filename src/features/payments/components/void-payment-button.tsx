"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { voidPayment } from "../actions";

export function VoidPaymentButton({ paymentId }: { paymentId: string }) {
  const [show, setShow] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleVoid() {
    startTransition(async () => {
      const result = await voidPayment(paymentId, reason);
      if (result.error) {
        setError(result.error);
      } else {
        setShow(false);
        setReason("");
        setError(null);
      }
    });
  }

  if (!show) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setShow(true)}>
        Void
      </Button>
    );
  }

  return (
    <div className="space-y-2 rounded-md border p-3">
      <Label htmlFor={`void-reason-${paymentId}`}>Void reason</Label>
      <Input
        id={`void-reason-${paymentId}`}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        className="min-h-11"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={handleVoid} disabled={pending || !reason.trim()}>
          {pending ? "Voiding..." : "Confirm"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setShow(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
