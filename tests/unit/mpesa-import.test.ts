import { describe, expect, it } from "vitest";

import { parseMpesaCsv, matchTransactions, type ParsedTransaction } from "@/features/mpesa/parser";

describe("parseMpesaCsv", () => {
  it("parses a standard M-Pesa CSV export", () => {
    const csv = `Transaction Date,Description,Amount,Balance,Reference
2026-12-05 14:30:00,Customer Transfer,10000,50000,ABC123
2026-12-04 10:15:00,Customer Transfer,5000,40000,DEF456
2026-12-03 09:00:00,Pay Bill,12000,35000,GHI789`;

    const result = parseMpesaCsv(csv);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      date: "2026-12-05",
      description: "Customer Transfer",
      amount: 10000,
      reference: "ABC123",
    });
    expect(result[1].amount).toBe(5000);
    expect(result[2].reference).toBe("GHI789");
  });

  it("handles different date formats", () => {
    const csv = `Date,Details,Amount,Balance,Code
05/12/2026 14:30,Payment,10000,50000,ABC123`;

    const result = parseMpesaCsv(csv);
    expect(result[0].date).toBe("2026-12-05");
  });

  it("ignores non-transaction rows (headers, footers)", () => {
    const csv = `M-Pesa Statement
Date,Details,Amount,Balance,Code
2026-12-05 14:30:00,Payment,10000,50000,ABC123
End of Statement
Total,10000`;

    const result = parseMpesaCsv(csv);
    expect(result).toHaveLength(1);
  });
});

describe("matchTransactions", () => {
  it("matches by exact reference", () => {
    const transactions: ParsedTransaction[] = [
      { date: "2026-12-05", description: "Payment", amount: 10000, reference: "ABC123" },
      { date: "2026-12-04", description: "Payment", amount: 5000, reference: "DEF456" },
    ];

    const tenancies = [
      { id: "t1", reference: "ABC123", expectedAmount: 10000 },
      { id: "t2", reference: "DEF456", expectedAmount: 5000 },
    ];

    const matches = matchTransactions(transactions, tenancies);
    expect(matches).toHaveLength(2);
    expect(matches[0]).toEqual({
      transaction: expect.any(Object),
      tenancyId: "t1",
      confidence: "exact",
    });
    expect(matches[1]).toEqual({
      transaction: expect.any(Object),
      tenancyId: "t2",
      confidence: "exact",
    });
  });

  it("matches by amount and date when reference missing", () => {
    const transactions = [
      { date: "2026-12-05", description: "Customer Transfer", amount: 10000, reference: "" },
    ];

    const tenancies = [{ id: "t1", expectedAmount: 10000, expectedDate: "2026-12-05" }];

    const matches = matchTransactions(transactions, tenancies);
    expect(matches).toHaveLength(1);
    expect(matches[0].confidence).toBe("high");
  });

  it("returns unmatched transactions", () => {
    const transactions = [
      { date: "2026-12-05", description: "Unknown", amount: 9999, reference: "XYZ999" },
    ];

    const _tenancies = [{ id: "t1", reference: "ABC123", expectedAmount: 10000 }];

    const matches = matchTransactions(transactions, []);
    expect(matches).toHaveLength(1);
    expect(matches[0].confidence).toBe("none");
  });
});
