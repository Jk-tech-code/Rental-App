/** Pure, integer-KES balance rules. No floats, no database access. */

export interface ChargeLike {
  amount: number;
}

export interface PaymentLike {
  amount: number;
  voided_at?: string | null;
}

export function totalCharges(charges: ReadonlyArray<ChargeLike>): number {
  return charges.reduce((sum, charge) => sum + charge.amount, 0);
}

export function totalPaid(payments: ReadonlyArray<PaymentLike>): number {
  return payments.reduce((sum, payment) => (payment.voided_at ? sum : sum + payment.amount), 0);
}

export function computeBalance(
  charges: ReadonlyArray<ChargeLike>,
  payments: ReadonlyArray<PaymentLike>,
): number {
  return totalCharges(charges) - totalPaid(payments);
}

export type PaymentStatus = "paid" | "partial" | "unpaid";

export function paymentStatus(balance: number, _paid: number): PaymentStatus {
  if (balance <= 0) return "paid";
  return _paid > 0 ? "partial" : "unpaid";
}

export function daysLate(dueDate: string, asOf: string): number {
  const due = new Date(`${dueDate}T00:00:00Z`).getTime();
  const current = new Date(`${asOf}T00:00:00Z`).getTime();
  const diff = Math.floor((current - due) / 86_400_000);
  return diff > 0 ? diff : 0;
}
