import { z } from "zod";

export const recordPaymentSchema = z.object({
  tenancy_id: z.uuid(),
  amount: z.number().int().positive("Amount must be greater than zero"),
  method: z.enum(["mpesa", "cash", "bank"]),
  reference: z.string().trim().min(1).optional().nullable(),
  paid_on: z.iso.date(),
});

export const voidPaymentSchema = z.object({
  payment_id: z.uuid(),
  reason: z.string().trim().min(1, "A void reason is required"),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type VoidPaymentInput = z.infer<typeof voidPaymentSchema>;
