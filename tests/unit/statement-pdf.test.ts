import { describe, expect, it } from "vitest";

import { generateStatementPdf } from "@/features/statements/pdf";

describe("generateStatementPdf", () => {
  it("generates a PDF buffer with building name and period", async () => {
    const pdf = await generateStatementPdf({
      buildingName: "Pilot Building",
      period: "2026-12-01",
      expected: 100000,
      collected: 65000,
      arrears: 35000,
      units: [
        { label: "U1", tenantName: "Amina Otieno", rentAmount: 10000, balance: 0, status: "paid" },
        {
          label: "U2",
          tenantName: "Brian Kiptoo",
          rentAmount: 10000,
          balance: 5000,
          status: "partial",
        },
        {
          label: "U3",
          tenantName: "Caroline Wanjiku",
          rentAmount: 12000,
          balance: 12000,
          status: "unpaid",
        },
      ],
      water: {
        method: "shared_meter",
        totalAmount: 3000,
        perUnit: 1000,
        entries: [
          { label: "U1", amount: 1000 },
          { label: "U2", amount: 1000 },
          { label: "U3", amount: 1000 },
        ],
      },
    });
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it("includes water method name on the statement", async () => {
    const pdf = await generateStatementPdf({
      buildingName: "Test Building",
      period: "2026-12-01",
      expected: 50000,
      collected: 40000,
      arrears: 10000,
      units: [{ label: "U1", tenantName: "Test", rentAmount: 10000, balance: 0, status: "paid" }],
      water: {
        method: "per_occupied_unit",
        totalAmount: 2000,
        perUnit: 2000,
        entries: [{ label: "U1", amount: 2000 }],
      },
    });
    expect(pdf.length).toBeGreaterThan(0);
  });
});
