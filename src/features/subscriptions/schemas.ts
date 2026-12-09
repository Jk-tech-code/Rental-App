import { z } from "zod";

export const subscriptionSchema = z.object({
  plan_code: z.string().min(1),
  email: z.string().email(),
  amount: z.number().int().positive(),
});

export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

export interface Subscription {
  id: string;
  landlord_id: string;
  plan_code: string;
  status: "active" | "cancelled" | "expired" | "pending";
  current_period_start: string;
  current_period_end: string;
  paystack_reference: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionPlan {
  code: string;
  name: string;
  amount: number; // KES per month
  features: string[];
}

export const PLANS: SubscriptionPlan[] = [
  {
    code: "starter",
    name: "Starter",
    amount: 1000,
    features: ["Up to 10 units", "Basic reporting", "SMS reminders", "Email support"],
  },
  {
    code: "professional",
    name: "Professional",
    amount: 2500,
    features: [
      "Up to 50 units",
      "Advanced reporting",
      "SMS reminders",
      "Priority support",
      "Excel export",
      "Public listings",
    ],
  },
  {
    code: "enterprise",
    name: "Enterprise",
    amount: 5000,
    features: [
      "Unlimited units",
      "Full reporting suite",
      "SMS + WhatsApp reminders",
      "Dedicated support",
      "Excel export",
      "Public listings",
      "API access",
      "Custom integrations",
    ],
  },
];
