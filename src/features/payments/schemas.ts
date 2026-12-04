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

export const generateChargesSchema = z.object({
  period: z.iso.date().refine((date) => /^\d{4}-\d{2}-01$/.test(date), {
    message: "Period must be the first day of the month",
  }),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type VoidPaymentInput = z.infer<typeof voidPaymentSchema>;
export type GenerateChargesInput = z.infer<typeof generateChargesSchema>;
