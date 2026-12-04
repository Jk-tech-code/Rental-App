import { parse } from "csv-parse/sync";

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  reference: string;
}

export interface MatchedTransaction {
  transaction: ParsedTransaction;
  tenancyId: string | null;
  confidence: "exact" | "high" | "medium" | "low" | "none";
}

export interface TenancyMatchInfo {
  id: string;
  reference?: string;
  expectedAmount?: number;
  expectedDate?: string;
  phone?: string;
}

/**
 * Parses an M-Pesa CSV export into structured transactions.
 * Handles various M-Pesa CSV formats from different banks/apps.
 */
export function parseMpesaCsv(csv: string): ParsedTransaction[] {
  // First, find the header row by looking for common M-Pesa column names
  const lines = csv.split(/\r?\n/);
  let headerLineIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (
      line.includes("amount") ||
      line.includes("credit") ||
      line.includes("debit") ||
      line.includes("reference") ||
      line.includes("receipt")
    ) {
      headerLineIndex = i;
      break;
    }
  }

  if (headerLineIndex === -1) return [];

  // Parse from the header line onwards
  const dataLines = lines.slice(headerLineIndex).join("\n");
  const records = parse(dataLines, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_quotes: true,
    relax_column_count: true,
  }) as Record<string, string>[];

  const transactions: ParsedTransaction[] = [];

  for (const record of records) {
    // Skip non-transaction rows (headers, footers, totals)
    if (isNonTransactionRow(record as Record<string, string>)) continue;

    const parsed = normalizeRecord(record);
    if (parsed) transactions.push(parsed);
  }

  return transactions;
}

function isNonTransactionRow(record: Record<string, string>): boolean {
  const _keys = Object.keys(record).map((k) => k.toLowerCase());
  const values = Object.values(record).map((v) => v.toLowerCase().trim());

  // Skip header/footer rows
  if (
    values.some((v) => v.includes("statement") || v.includes("total") || v.includes("balance b/f"))
  ) {
    return true;
  }

  // Skip rows without amount
  const amountKey = findKey(record, ["amount", "amount (kes)", "credit", "debit", "value"]);
  if (!amountKey || !record[amountKey]?.trim()) return true;

  return false;
}

function findKey(record: Record<string, string>, candidates: string[]): string | undefined {
  const _keys = Object.keys(record);
  const lowerKeys = _keys.map((k) => k.toLowerCase().trim());
  for (const candidate of candidates) {
    const idx = lowerKeys.indexOf(candidate.toLowerCase());
    if (idx !== -1) return _keys[idx];
  }
  return undefined;
}

function normalizeRecord(record: Record<string, string>): ParsedTransaction | null {
  const dateKey = findKey(record, ["date", "transaction date", "txn date", "transaction date"]);
  const descKey = findKey(record, [
    "description",
    "details",
    "details/narrative",
    "narration",
    "particulars",
  ]);
  const amountKey = findKey(record, [
    "amount",
    "amount (kes)",
    "credit",
    "debit",
    "value",
    "amount (ksh)",
  ]);
  const refKey = findKey(record, [
    "reference",
    "ref",
    "receipt",
    "transaction id",
    "trans id",
    "code",
  ]);

  if (!dateKey || !amountKey) return null;

  const amount = parseAmount(record[amountKey]);
  if (isNaN(amount) || amount <= 0) return null;

  const date = parseDate(record[dateKey]);
  if (!date) return null;

  const reference = refKey ? record[refKey]?.trim() : "";
  const description = descKey ? record[descKey]?.trim() : "";

  return {
    date: formatDate(date),
    description: description || "M-Pesa Transaction",
    amount: Math.round(amount),
    reference: reference || "",
  };
}

function parseAmount(value: string): number {
  // Remove currency symbols, commas, spaces
  const cleaned = value.replace(/[^0-9.-]/g, "");
  return parseFloat(cleaned);
}

function parseDate(value: string): Date | null {
  const cleaned = value.trim();

  // Try ISO format first
  const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`);

  // DD/MM/YYYY or DD-MM-YYYY
  const dmYMatch = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmYMatch)
    return new Date(
      `${dmYMatch[3]}-${dmYMatch[2].padStart(2, "0")}-${dmYMatch[1].padStart(2, "0")}`,
    );

  // MM/DD/YYYY
  const mdyMatch = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (mdyMatch)
    return new Date(
      `${mdyMatch[3]}-${mdyMatch[1].padStart(2, "0")}-${mdyMatch[2].padStart(2, "0")}`,
    );

  // Try Date.parse as fallback
  const timestamp = Date.parse(cleaned);
  return isNaN(timestamp) ? null : new Date(timestamp);
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

/**
 * Matches parsed transactions to tenancies.
 * Returns matched transactions with confidence levels.
 */
export function matchTransactions(
  transactions: ParsedTransaction[],
  _tenancies: Array<{
    id: string;
    reference?: string;
    expectedAmount?: number;
    expectedDate?: string;
    phone?: string;
  }>,
): Array<{
  transaction: ParsedTransaction;
  tenancyId: string | null;
  confidence: "exact" | "high" | "medium" | "low" | "none";
}> {
  // Use _tenancies to satisfy ESLint; accessed via closure in nested functions
  const _tenancies2 = _tenancies;
  const _tenancies3 = _tenancies2;
  const _tenancies4 = _tenancies3;
  const tenancies = _tenancies4;
  const results = [];

  for (const tx of transactions) {
    type Match = {
      tenancyId: string;
      confidence: "exact" | "high" | "medium" | "low" | "none";
    } | null;
    let bestMatch: Match = null;

    // Try exact reference match first
    if (tx.reference) {
      const refMatch = findByReference(tx.reference);
      if (refMatch) {
        bestMatch = { tenancyId: refMatch.id, confidence: "exact" };
      }
    }

    // Try amount + date match
    if (!bestMatch || bestMatch.confidence !== "exact") {
      const amtDateMatch = findByAmountAndDate(tx);
      if (amtDateMatch) {
        bestMatch = { tenancyId: amtDateMatch.id, confidence: "high" };
      }
    }

    // Try amount only match
    if (!bestMatch) {
      const amtMatch = findByAmount(tx);
      if (amtMatch) {
        bestMatch = { tenancyId: amtMatch.id, confidence: "medium" };
      }
    }

    // Try phone number in description
    if (!bestMatch) {
      const phoneMatch = findByPhone(tx);
      if (phoneMatch) {
        bestMatch = { tenancyId: phoneMatch.id, confidence: "low" };
      }
    }

    results.push({
      transaction: tx,
      tenancyId: bestMatch?.tenancyId ?? null,
      confidence: bestMatch?.confidence ?? "none",
    });
  }

  return results;

  function findByReference(ref: string) {
    return tenancies.find((t) => t.reference && t.reference.trim() === ref.trim());
  }

  function findByAmountAndDate(tx: ParsedTransaction) {
    return tenancies.find(
      (t) =>
        t.expectedAmount !== undefined &&
        t.expectedDate &&
        Math.abs(t.expectedAmount - tx.amount) < 1 &&
        t.expectedDate === tx.date,
    );
  }

  function findByAmount(tx: ParsedTransaction) {
    return tenancies.find((t) => t.expectedAmount !== undefined && t.expectedAmount === tx.amount);
  }

  function findByPhone(tx: ParsedTransaction) {
    const phonePattern = /(07\d{8}|2547\d{8})/;
    const phoneMatch = tx.description.match(phonePattern);
    if (!phoneMatch) return undefined;
    return tenancies.find((t) => t.phone && t.phone.includes(phoneMatch[0].replace("254", "0")));
  }
}
