import { describe, expect, it } from "vitest";

import { createLandlordSchema, inviteMemberSchema, loginSchema } from "@/features/auth/schemas";

describe("loginSchema", () => {
  it("accepts a valid email and password", () => {
    expect(
      loginSchema.safeParse({ email: "user@example.com", password: "secret123" }).success,
    ).toBe(true);
  });

  it("rejects an invalid email or a short password", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "secret123" }).success).toBe(
      false,
    );
    expect(loginSchema.safeParse({ email: "user@example.com", password: "short" }).success).toBe(
      false,
    );
  });
});

describe("createLandlordSchema", () => {
  it("requires a name and allows optional contact details", () => {
    expect(
      createLandlordSchema.safeParse({ name: "Pilot Landlord", phone: "", email: "" }).success,
    ).toBe(true);
    expect(createLandlordSchema.safeParse({ name: "" }).success).toBe(false);
  });
});

describe("inviteMemberSchema", () => {
  it("requires a landlord id, email and supported role", () => {
    expect(
      inviteMemberSchema.safeParse({
        landlordId: "30000000-0000-4000-8000-000000000001",
        email: "caretaker@example.com",
        role: "caretaker",
        fullName: "",
      }).success,
    ).toBe(true);
    expect(
      inviteMemberSchema.safeParse({
        landlordId: "not-a-uuid",
        email: "caretaker@example.com",
        role: "caretaker",
      }).success,
    ).toBe(false);
    expect(
      inviteMemberSchema.safeParse({
        landlordId: "30000000-0000-4000-8000-000000000001",
        email: "caretaker@example.com",
        role: "tenant",
      }).success,
    ).toBe(false);
  });
});
