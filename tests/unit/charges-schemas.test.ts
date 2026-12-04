import { describe, expect, it } from "vitest";

import { generateChargesSchema, lateFeesSchema } from "@/features/charges/schemas";

describe("generateChargesSchema", () => {
  it("accepts the first day of a month", () => {
    expect(generateChargesSchema.safeParse({ period: "2026-12-01" }).success).toBe(true);
  });

  it("rejects a mid-month date", () => {
    expect(generateChargesSchema.safeParse({ period: "2026-12-05" }).success).toBe(false);
  });

  it("accepts an optional landlord id for super admins", () => {
    expect(
      generateChargesSchema.safeParse({
        period: "2026-12-01",
        landlordId: "80000000-0000-4000-8000-000000000001",
      }).success,
    ).toBe(true);
  });
});

describe("lateFeesSchema", () => {
  it("accepts a date and optional landlord id", () => {
    expect(
      lateFeesSchema.safeParse({
        asOf: "2026-12-10",
        landlordId: "80000000-0000-4000-8000-000000000001",
      }).success,
    ).toBe(true);
  });
});
