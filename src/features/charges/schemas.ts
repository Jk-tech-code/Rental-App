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

export type GenerateChargesInput = z.infer<typeof generateChargesSchema>;
export type LateFeesInput = z.infer<typeof lateFeesSchema>;
