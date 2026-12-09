import { describe, expect, it } from "vitest";

import {
  generateBalancesExport,
  generateExcel,
  generateExpensesExport,
  generatePaymentsExport,
} from "@/lib/excel";

describe("Excel Export", () => {
  it("generates Excel buffer with correct structure", () => {
    const buffer = generateExcel({
      sheetName: "Test",
      filename: "test.xlsx",
      headers: ["Name", "Amount"],
      rows: [
        { Name: "Item 1", Amount: 100 },
        { Name: "Item 2", Amount: 200 },
      ],
    });

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("generates payments export", () => {
    const payments = [
      {
        id: "1",
        amount: 10000,
        method: "mpesa",
        reference: "MP123456",
        paid_on: "2026-12-01",
        tenancy: {
          unit: { label: "U1" },
          tenant: { full_name: "John Doe" },
        },
      },
    ];

    const buffer = generatePaymentsExport(payments);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("generates expenses export", () => {
    const expenses = [
      {
        id: "1",
        category: "maintenance",
        description: "Plumbing repair",
        amount: 5000,
        incurred_on: "2026-12-01",
        building: { name: "Building A" },
      },
    ];

    const buffer = generateExpensesExport(expenses);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("generates balances export", () => {
    const balances = [
      {
        tenancy_id: "1",
        balance: 5000,
        tenancy: {
          unit: { label: "U1" },
          tenant: { full_name: "John Doe" },
          rent_amount: 10000,
        },
      },
    ];

    const buffer = generateBalancesExport(balances);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("handles empty data gracefully", () => {
    const buffer = generateExcel({
      sheetName: "Empty",
      filename: "empty.xlsx",
      headers: ["Col1", "Col2"],
      rows: [],
    });

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });
});
