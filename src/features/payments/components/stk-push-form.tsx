"use client";

import { useState, useTransition } from "react";
import { Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initiateStkPushPayment } from "@/features/payments/stk-actions";
import { checkPaymentStatus } from "@/features/payments/verify-actions";
import type { ActionState } from "@/features/auth/action-state";

interface StkPushFormProps {
  tenancyId: string;
  amount: number;
  unitLabel: string;
}

export function StkPushForm({ tenancyId, amount, unitLabel }: StkPushFormProps) {
  const [state, setState] = useState<ActionState>({});
  const [phone, setPhone] = useState("");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await initiateStkPushPayment(state, formData);
      setState(result);
      if (result.success && result.stkRequestId) {
        setPaymentId(result.stkRequestId);
      }
    });
  };

  const handleCheckStatus = async () => {
    if (!paymentId) return;
    setIsChecking(true);
    try {
      const result = await checkPaymentStatus(paymentId);
      setState(result);
      if (result.success) {
        setPaymentId(null);
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-brand-primary" />
        <h3 className="font-semibold">M-Pesa STK Push</h3>
      </div>

      <div className="rounded-lg bg-muted p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Amount</span>
          <span className="font-semibold">KES {amount.toLocaleString()}</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Unit</span>
          <span className="text-sm">{unitLabel}</span>
        </div>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <input type="hidden" name="tenancy_id" value={tenancyId} />
        <input type="hidden" name="amount" value={amount} />

        <div className="space-y-2">
          <Label htmlFor="stk-phone">Phone Number</Label>
          <Input
            id="stk-phone"
            name="phone"
            type="tel"
            placeholder="254712345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            pattern="254[17]\d{8}"
            title="Enter a valid Kenyan phone number (254XXXXXXXXX)"
          />
          <p className="text-xs text-muted-foreground">
            You will receive an STK push notification on this phone.
          </p>
        </div>

        {state.error && <p className="text-sm text-destructive">{state.error}</p>}
        {state.success && (
          <div className="rounded-md bg-green-50 p-3 text-sm text-green-800">{state.message}</div>
        )}

        <div className="flex gap-2">
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending ? "Sending..." : "Send STK Push"}
          </Button>

          {paymentId && (
            <Button
              type="button"
              variant="outline"
              onClick={handleCheckStatus}
              disabled={isChecking}
            >
              {isChecking ? "Checking..." : "Check Status"}
            </Button>
          )}
        </div>
      </form>

      {state.success && paymentId && (
        <p className="text-xs text-muted-foreground">
          Enter your M-Pesa PIN on your phone to complete the payment.
        </p>
      )}
    </div>
  );
}
