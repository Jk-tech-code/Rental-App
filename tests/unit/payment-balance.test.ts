import { describe, expect, it } from "vitest";

import {
  computeBalance,
  daysLate,
  paymentStatus,
  totalCharges,
  totalPaid,
} from "@/features/payments/balance";

const charge = (amount: number) => ({ amount });
const payment = (amount: number, voided = false) => ({
  amount,
  voided_at: voided ? "2026-12-05T09:00:00Z" : null,
});

describe("totalCharges", () => {
  it("sums integer charges", () => {
    expect(totalCharges([charge(10000), charge(500), charge(250)])).toBe(10750);
  });

  it("returns zero for no charges", () => {
    expect(totalCharges([])).toBe(0);
  });
});

describe("totalPaid", () => {
  it("excludes voided payments", () => {
    expect(totalPaid([payment(6000), payment(4000, true)])).toBe(6000);
  });

  it("sums partial payments", () => {
    expect(totalPaid([payment(3000), payment(2500), payment(500)])).toBe(6000);
  });
});

describe("computeBalance", () => {
  it("derives charges minus non-voided payments", () => {
    expect(computeBalance([charge(10000)], [payment(6000), payment(4000, true)])).toBe(4000);
  });

  it("allows a credit balance from overpayment", () => {
    expect(computeBalance([charge(10000)], [payment(12000)])).toBe(-2000);
  });
});

describe("paymentStatus", () => {
  it("classifies paid, partial and unpaid", () => {
    expect(paymentStatus(0, 10000)).toBe("paid");
    expect(paymentStatus(4000, 6000)).toBe("partial");
    expect(paymentStatus(10000, 0)).toBe("unpaid");
  });

  it("treats credit as paid", () => {
    expect(paymentStatus(-2000, 12000)).toBe("paid");
  });
});

// Ported from calculatePartialPaymentStatus(charge, paid) in money.ts.
// Equivalent inputs: balance = charge - paid.
describe("paymentStatus (ported cases)", () => {
  it("marks a fully paid charge as paid", () => {
    expect(paymentStatus(10000 - 10000, 10000)).toBe("paid");
  });

  it("marks a part-paid charge as partial", () => {
    expect(paymentStatus(10000 - 6000, 6000)).toBe("partial");
  });

  it("marks an unpaid charge as unpaid", () => {
    expect(paymentStatus(10000 - 0, 0)).toBe("unpaid");
  });

  it("marks an overpaid charge as paid", () => {
    expect(paymentStatus(10000 - 12000, 12000)).toBe("paid");
  });
});

describe("daysLate", () => {
  it("returns zero when not past due", () => {
    expect(daysLate("2026-12-05", "2026-12-05")).toBe(0);
    expect(daysLate("2026-12-05", "2026-12-03")).toBe(0);
  });

  it("counts days after the due date", () => {
    expect(daysLate("2026-12-05", "2026-12-20")).toBe(15);
  });
});
