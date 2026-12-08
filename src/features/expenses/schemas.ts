import { z } from "zod";

export const expenseSchema = z.object({
  building_id: z.uuid().nullable().optional(),
  category: z.enum(["maintenance", "repair", "utility", "insurance", "tax", "other"]),
  description: z.string().trim().min(1, "Description is required"),
  amount: z.number().int().positive("Amount must be greater than zero"),
  incurred_on: z.iso.date(),
});

export const checklistItemSchema = z.object({
  name: z.string().trim().min(1),
  checked: z.boolean(),
  notes: z.string().optional(),
});

export const checklistSchema = z.object({
  tenancy_id: z.uuid(),
  type: z.enum(["move_in", "move_out"]),
  items: z.array(checklistItemSchema).min(1, "At least one checklist item is required"),
  notes: z.string().optional(),
});

export const rentIncreaseSchema = z.object({
  tenancy_id: z.uuid(),
  new_amount: z.number().int().positive("New amount must be greater than zero"),
  effective_date: z.iso.date(),
  notice_date: z.iso.date(),
  reason: z.string().trim().optional(),
});

export const maintenanceRequestSchema = z.object({
  unit_id: z.uuid().nullable().optional(),
  tenancy_id: z.uuid().nullable().optional(),
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  estimated_cost: z.number().int().min(0).nullable().optional(),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
export type ChecklistInput = z.infer<typeof checklistSchema>;
export type RentIncreaseInput = z.infer<typeof rentIncreaseSchema>;
export type MaintenanceRequestInput = z.infer<typeof maintenanceRequestSchema>;
