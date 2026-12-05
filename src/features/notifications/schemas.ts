import { z } from "zod";

const template = z
  .string()
  .trim()
  .min(1, "Template is required")
  .max(160, "SMS is limited to 160 characters");

export const updateSmsSettingsSchema = z.object({
  enabled: z.boolean(),
  days_before: z.number().int().min(0).max(30),
  days_after: z.number().int().min(0).max(30),
  template_before: template,
  template_due: template,
  template_after: template,
});

export const updateTenantSmsPrefSchema = z.object({
  tenancyId: z.uuid(),
  smsEnabled: z.boolean(),
});

export const topUpCreditsSchema = z.object({
  landlordId: z.uuid(),
  credits: z.number().int().positive().max(10000),
});

export type UpdateSmsSettingsInput = z.infer<typeof updateSmsSettingsSchema>;
export type UpdateTenantSmsPrefInput = z.infer<typeof updateTenantSmsPrefSchema>;
export type TopUpCreditsInput = z.infer<typeof topUpCreditsSchema>;
