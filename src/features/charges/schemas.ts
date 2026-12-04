import { z } from "zod";

export const generateChargesSchema = z.object({
  period: z.iso.date().refine((date) => /^\d{4}-\d{2}-01$/.test(date), {
    message: "Period must be the first day of the month",
  }),
  landlordId: z.uuid().optional(),
});

export const lateFeesSchema = z.object({
  asOf: z.iso.date(),
  landlordId: z.uuid().optional(),
});

export const createChargeSchema = z.object({
  tenancyId: z.uuid(),
  period: z.iso.date().refine((date) => /^\d{4}-\d{2}-01$/.test(date), {
    message: "Period must be the first day of the month",
  }),
  type: z.enum(["deposit", "service", "other"]),
  amount: z.number().int().positive("Amount must be greater than zero"),
  description: z.string().trim().min(1).optional(),
  dueDate: z.iso.date().optional(),
});

export const postWaterBillSchema = z.object({
  waterBillId: z.uuid(),
});

export type GenerateChargesInput = z.infer<typeof generateChargesSchema>;
export type LateFeesInput = z.infer<typeof lateFeesSchema>;
export type CreateChargeInput = z.infer<typeof createChargeSchema>;
export type PostWaterBillInput = z.infer<typeof postWaterBillSchema>;
