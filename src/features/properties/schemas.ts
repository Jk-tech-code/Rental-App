import { z } from "zod";

const optionalText = z
  .union([z.string().trim(), z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

const positiveInt = z.number().int().positive("Must be a positive integer");
const nonNegativeInt = z.number().int().min(0, "Must be a non-negative integer");

export const createBuildingSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  location: optionalText,
  water_mode: z.enum(["none", "shared_meter", "individual", "flat"]),
});

export const updateBuildingSchema = createBuildingSchema.partial();

export const createUnitSchema = z.object({
  buildingId: z.uuid(),
  label: z.string().trim().min(1, "Label is required"),
  unit_type: optionalText,
  default_rent: nonNegativeInt,
  status: z.enum(["vacant", "occupied"]),
});

export const updateUnitSchema = createUnitSchema.partial();

export const createTenantSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required"),
  phone: optionalText,
  alt_phone: optionalText,
  notes: optionalText,
});

export const updateTenantSchema = createTenantSchema.partial();

const lateFeeRuleSchema = z
  .object({
    grace_days: z.number().int().min(0, "Grace days must be >= 0"),
    amount: z.number().int().min(0, "Late fee amount must be >= 0"),
  })
  .nullable()
  .optional();

export const createTenancySchema = z.object({
  unitId: z.uuid(),
  tenantId: z.uuid(),
  start_date: z.iso.date(),
  end_date: z.iso.date().optional().nullable(),
  rent_amount: nonNegativeInt,
  deposit_amount: nonNegativeInt.optional(),
  due_day: z.number().int().min(1).max(31),
  late_fee_rule: lateFeeRuleSchema,
  status: z.enum(["active", "ended"]),
});

export const updateTenancySchema = createTenancySchema.partial();

export type CreateBuildingInput = z.infer<typeof createBuildingSchema>;
export type UpdateBuildingInput = z.infer<typeof updateBuildingSchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
export type CreateTenancyInput = z.infer<typeof createTenancySchema>;
export type UpdateTenancyInput = z.infer<typeof updateTenancySchema>;
