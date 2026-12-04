import { describe, expect, it } from "vitest";

import { calculateArrears, isOverdue } from "@/lib/money";

describe("money utilities for charges and payments", () => {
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
});
