/**
 * All monetary amounts in Kitengela Rentals are integer KES.
 * This module is the only home for KES formatting and arithmetic helpers.
 * Balance rules that need rows (charges/payments) live in features/payments/balance.ts.
 */
export function formatKES(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new Error("KES amounts must be integers");
  }

  return `KES ${amount.toLocaleString("en-KE")}`;
}

/** Arrears owed: never negative. For the signed ledger balance use computeBalance. */
export function calculateArrears(params: { totalCharges: number; totalPaid: number }): number {
  const balance = params.totalCharges - params.totalPaid;
  return balance > 0 ? balance : 0;
}

export function isOverdue(params: { dueDate: string; balance: number; asOf: string }): boolean {
  if (params.balance <= 0) return false;
  return new Date(params.dueDate) < new Date(params.asOf);
}

export type PaymentStatus = "unpaid" | "partial" | "paid";
