export interface MriSummaryInput {
  grossRent: number;
  taxRate: number;
  period: string;
}

export interface MriSummaryOutput {
  grossRent: number;
  taxAmount: number;
  taxRate: number;
  period: string;
  filingDeadline: string;
  disclaimer: string;
}

/**
 * Computes the Monthly Rental Income (MRI) summary for Kenya.
 * Tax is 7.5% of gross rent (configurable), filing deadline is the 20th of the following month.
 * This is a helper, not tax advice.
 */
export function generateMriSummary(input: MriSummaryInput): MriSummaryOutput {
  const { grossRent, taxRate, period } = input;

  if (!Number.isInteger(grossRent) || grossRent < 0)
    throw new Error("Gross rent must be a non-negative integer");
  if (taxRate < 0 || taxRate > 1) throw new Error("Tax rate must be between 0 and 1");

  const taxAmount = Math.round(grossRent * taxRate);

  const [yearStr, monthStr] = period.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  let filingYear = year;
  let filingMonth = month + 1;
  if (filingMonth > 12) {
    filingMonth = 1;
    filingYear += 1;
  }

  const filingDeadline = `${filingYear}-${String(filingMonth).padStart(2, "0")}-20`;

  return {
    grossRent,
    taxAmount,
    taxRate,
    period,
    filingDeadline,
    disclaimer:
      "This is a computational helper only. It is not tax advice. Confirm with KRA before filing.",
  };
}
