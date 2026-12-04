/** Pure, integer-KES water splitting rules. No floats, no database access. */

export type WaterSplitMethod = "equal" | "per_occupied_unit" | "flat_per_unit";

export interface WaterBillInput {
  totalAmount: number;
  totalUnits: number;
  occupiedUnits: number;
  method: WaterSplitMethod;
}

/**
 * Returns one integer charge per billed unit:
 * - equal: split the meter total across every unit in the building
 * - per_occupied_unit: split the meter total across occupied units only
 * - flat_per_unit: charge `totalAmount` to each occupied unit
 * Remainders from integer division go to the first units so the sum is exact.
 */
export function splitWaterBill(input: WaterBillInput): number[] {
  const { totalAmount, totalUnits, occupiedUnits, method } = input;

  if (!Number.isInteger(totalAmount)) throw new Error("Water amount must be an integer");
  if (!Number.isInteger(totalUnits) || !Number.isInteger(occupiedUnits)) {
    throw new Error("Unit counts must be integers");
  }
  if (totalAmount < 0) throw new Error("Water amount cannot be negative");
  if (totalUnits < 0 || occupiedUnits < 0) throw new Error("Unit counts cannot be negative");
  if (occupiedUnits > totalUnits) throw new Error("occupied units cannot exceed total units");
  if (occupiedUnits === 0) return [];

  if (method === "flat_per_unit") {
    return Array.from({ length: occupiedUnits }, () => totalAmount);
  }

  const count = method === "equal" ? totalUnits : occupiedUnits;
  if (count === 0) return [];

  const base = Math.floor(totalAmount / count);
  const remainder = totalAmount - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}
