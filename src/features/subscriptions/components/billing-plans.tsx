"use client";

import { useEffect, useActionState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { initiateSubscription } from "@/features/subscriptions/actions";
import { PLANS } from "@/features/subscriptions/schemas";

interface BillingPlansProps {
  currentPlan: string | null;
}

export function BillingPlans({ currentPlan }: BillingPlansProps) {
  const [state, formAction, isPending] = useActionState(initiateSubscription, {});

  useEffect(() => {
    if (state.paymentUrl) {
      window.location.href = state.paymentUrl;
    }
  }, [state.paymentUrl]);

  return (
    <div className="space-y-4">
      {state.error && (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = plan.code === currentPlan;
          return (
            <Card key={plan.code} className={isCurrent ? "border-brand-primary" : undefined}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{plan.name}</span>
                  {isCurrent && (
                    <span className="rounded-full bg-brand-primary/10 px-2 py-1 text-xs text-brand-primary">
                      Current
                    </span>
                  )}
                </CardTitle>
                <p className="text-2xl font-bold">
                  KES {plan.amount.toLocaleString()}
                  <span className="text-sm font-normal text-muted-foreground">/month</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-brand-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>

                {!isCurrent && (
                  <form action={formAction}>
                    <input type="hidden" name="plan_code" value={plan.code} />
                    <Button
                      type="submit"
                      className="w-full"
                      variant={currentPlan ? "outline" : "default"}
                      disabled={isPending}
                    >
                      {isPending ? "Processing..." : currentPlan ? "Switch plan" : "Subscribe"}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        Payments are processed securely by Paystack. Cancel anytime from this page.
      </p>
    </div>
  );
}
