import { describe, expect, it } from "vitest";

import {
  formatKES,
  calculateArrears,
  isOverdue,
  calculatePartialPaymentStatus,
} from "@/lib/money";

describe("money utilities for charges and payments", () => {
  describe("formatKES", () => {
    it("formats zero", () => {
      expect(formatKES(0)).toBe("KES 0");
    });

    it("formats with thousands separator", () => {
      expect(formatKES(10000)).toBe("KES 10,000");
      expect(formatKES(1234567)).toBe("KES 1,234,567");
    });

    it("rejects non-integer", () => {
      expect(() => formatKES(100.5)).toThrow(/integer/);
    });
  });

  describe("calculateArrears", () => {
    it("returns positive when charges exceed payments", () => {
      expect(calculateArrears({ totalCharges: 10000, totalPaid: 6000 })).toBe(4000);
    });

    it("returns zero when payments cover charges", () => {
      expect(calculateArrears({ totalCharges: 10000, totalPaid: 10000 })).toBe(0);
    });

    it("returns zero when overpaid (never negative)", () => {
      expect(calculateArrears({ totalCharges: 10000, totalPaid: 12000 })).toBe(0);
    });
  });

  describe("isOverdue", () => {
    it("returns true when due date has passed and balance > 0", () => {
      expect(isOverdue({ dueDate: "2026-01-05", balance: 4000, asOf: "2026-01-10" })).toBe(true);
    });

    it("returns false when balance is zero", () => {
      expect(isOverdue({ dueDate: "2026-01-05", balance: 0, asOf: "2026-01-10" })).toBe(false);
    });

    it("returns false when due date is in future", () => {
      expect(isOverdue({ dueDate: "2026-01-10", balance: 4000, asOf: "2026-01-05" })).toBe(false);
    });
  });

  describe("calculatePartialPaymentStatus", () => {
    it("returns 'paid' when payment covers charge", () => {
      expect(calculatePartialPaymentStatus(10000, 10000)).toBe("paid");
    });

    it("returns 'partial' when payment is less than charge", () => {
      expect(calculatePartialPaymentStatus(10000, 6000)).toBe("partial");
    });

    it("returns 'unpaid' when no payment", () => {
      expect(calculatePartialPaymentStatus(10000, 0)).toBe("unpaid");
    });

    it("returns 'paid' when overpaid", () => {
      expect(calculatePartialPaymentStatus(10000, 12000)).toBe("paid");
    });
  });
});
