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
