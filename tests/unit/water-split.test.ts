import { describe, expect, it } from "vitest";

import { splitWaterBill } from "@/features/fees/water";

describe("splitWaterBill", () => {
  it("splits a shared-meter bill equally across all units", () => {
    const amounts = splitWaterBill({
      totalAmount: 10000,
      totalUnits: 3,
      occupiedUnits: 3,
      method: "equal",
    });
    expect(amounts).toEqual([3334, 3333, 3333]);
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it("splits across occupied units only", () => {
    expect(
      splitWaterBill({
        totalAmount: 9000,
        totalUnits: 5,
        occupiedUnits: 2,
        method: "per_occupied_unit",
      }),
    ).toEqual([4500, 4500]);
  });

  it("charges a flat amount to every occupied unit", () => {
    const amounts = splitWaterBill({
      totalAmount: 500,
      totalUnits: 4,
      occupiedUnits: 2,
      method: "flat_per_unit",
    });
    expect(amounts).toEqual([500, 500]);
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it("returns no charges when no unit is occupied", () => {
    expect(
      splitWaterBill({ totalAmount: 1000, totalUnits: 3, occupiedUnits: 0, method: "equal" }),
    ).toEqual([]);
  });

  it("rejects non-integer or negative amounts", () => {
    expect(() =>
      splitWaterBill({ totalAmount: 10.5, totalUnits: 2, occupiedUnits: 2, method: "equal" }),
    ).toThrow(/integer/);
    expect(() =>
      splitWaterBill({ totalAmount: -100, totalUnits: 2, occupiedUnits: 2, method: "equal" }),
    ).toThrow(/negative/);
  });

  it("rejects occupied units greater than total units", () => {
    expect(() =>
      splitWaterBill({ totalAmount: 1000, totalUnits: 2, occupiedUnits: 3, method: "equal" }),
    ).toThrow(/occupied/);
  });
});
