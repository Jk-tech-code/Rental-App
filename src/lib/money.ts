/**
 * All monetary amounts in Kitengela Rentals are integer KES.
 * Never use floats for money: format and validate at the boundary.
 */
export function formatKES(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new Error("KES amounts must be integers");
  }

  return `KES ${amount.toLocaleString("en-KE")}`;
}

export function calculateArrears(params: { totalCharges: number; totalPaid: number }): number {
  const balance = params.totalCharges - params.totalPaid;
  return balance > 0 ? balance : 0;
}

export function isOverdue(params: { dueDate: string; balance: number; asOf: string }): boolean {
  if (params.balance <= 0) return false;
  return new Date(params.dueDate) < new Date(params.asOf);
}

export type PaymentStatus = "unpaid" | "partial" | "paid";

export function calculatePartialPaymentStatus(chargeAmount: number, paidAmount: number): PaymentStatus {
  if (paidAmount <= 0) return "unpaid";
  if (paidAmount >= chargeAmount) return "paid";
  return "partial";
}
