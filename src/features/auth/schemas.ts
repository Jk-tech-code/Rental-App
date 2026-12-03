import { z } from "zod";

const optionalText = z
  .union([z.string().trim(), z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const createLandlordSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: optionalText,
  email: z
    .union([z.email(), z.literal("")])
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export const inviteMemberSchema = z.object({
  landlordId: z.uuid(),
  email: z.email(),
  role: z.enum(["landlord", "caretaker"]),
  fullName: optionalText,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateLandlordInput = z.infer<typeof createLandlordSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
