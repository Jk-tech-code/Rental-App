import { describe, expect, it } from "vitest";

import {
  generateChargesSchema,
  recordPaymentSchema,
  voidPaymentSchema,
} from "@/features/payments/schemas";

describe("recordPaymentSchema", () => {
  it("accepts a valid M-Pesa payment", () => {
    const result = recordPaymentSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      amount: 5000,
      method: "mpesa",
      reference: "ABC123",
      paid_on: "2026-12-05",
    });
    expect(result.success).toBe(true);
  });

  it("accepts cash without a reference", () => {
    const result = recordPaymentSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      amount: 2500,
      method: "cash",
      paid_on: "2026-12-05",
    });
    expect(result.success).toBe(true);
  });

  it("rejects zero or negative amounts", () => {
    const result = recordPaymentSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      amount: 0,
      method: "cash",
      paid_on: "2026-12-05",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unsupported method", () => {
    const result = recordPaymentSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      amount: 1000,
      method: "card",
      paid_on: "2026-12-05",
    });
    expect(result.success).toBe(false);
  });
});

describe("voidPaymentSchema", () => {
  it("requires a reason", () => {
    const payment_id = "30000000-0000-4000-8000-000000000071";
    expect(voidPaymentSchema.safeParse({ payment_id, reason: "" }).success).toBe(false);
    expect(voidPaymentSchema.safeParse({ payment_id, reason: "duplicate" }).success).toBe(true);
  });
});

describe("generateChargesSchema", () => {
  it("accepts the first day of a month", () => {
    expect(generateChargesSchema.safeParse({ period: "2026-12-01" }).success).toBe(true);
  });

  it("rejects a mid-month date", () => {
    expect(generateChargesSchema.safeParse({ period: "2026-12-05" }).success).toBe(false);
  });
});
