import { describe, expect, it } from "vitest";

import { generateMriSummary } from "@/features/statements/mri";

describe("generateMriSummary", () => {
  it("computes gross rent, tax at configured rate, and filing deadline", () => {
    const summary = generateMriSummary({
      grossRent: 1000000,
      taxRate: 0.075,
      period: "2026-12-01",
    });
    expect(summary.grossRent).toBe(1000000);
    expect(summary.taxAmount).toBe(75000);
    expect(summary.filingDeadline).toBe("2027-01-20");
    expect(summary.disclaimer).toContain("not tax advice");
  });

  it("handles different tax rates", () => {
    const summary = generateMriSummary({
      grossRent: 500000,
      taxRate: 0.1,
      period: "2026-01-01",
    });
    expect(summary.taxAmount).toBe(50000);
    expect(summary.filingDeadline).toBe("2026-02-20");
  });
});
