/**
 * Excel export utility using SheetJS (xlsx).
 * Generates .xlsx files for reports and data export.
 */

import * as XLSX from "xlsx";

export interface ExportRow {
  [key: string]: string | number | boolean | null | undefined;
}

export interface ExportOptions {
  sheetName: string;
  filename: string;
  headers: string[];
  rows: ExportRow[];
}

/**
 * Generate an Excel file buffer from data.
 */
export function generateExcel(options: ExportOptions): Buffer {
  const { sheetName, headers, rows } = options;

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });

  // Set column widths
  const colWidths = headers.map((h) => ({ wch: Math.max(h.length + 2, 12) }));
  ws["!cols"] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Generate buffer
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

/**
 * Generate Excel for payment history.
 */
export function generatePaymentsExport(
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    reference: string | null;
    paid_on: string;
    tenancy?: {
      unit?: { label: string } | null;
      tenant?: { full_name: string } | null;
    } | null;
  }>,
): Buffer {
  const headers = ["Date", "Unit", "Tenant", "Amount (KES)", "Method", "Reference"];
  const rows = payments.map((p) => ({
    Date: p.paid_on,
    Unit: p.tenancy?.unit?.label ?? "",
    Tenant: p.tenancy?.tenant?.full_name ?? "",
    "Amount (KES)": p.amount,
    Method: p.method,
    Reference: p.reference ?? "",
  }));

  return generateExcel({
    sheetName: "Payments",
    filename: `payments_${new Date().toISOString().split("T")[0]}.xlsx`,
    headers,
    rows,
  });
}

/**
 * Generate Excel for expenses.
 */
export function generateExpensesExport(
  expenses: Array<{
    id: string;
    category: string;
    description: string;
    amount: number;
    incurred_on: string;
    building?: { name: string } | null;
  }>,
): Buffer {
  const headers = ["Date", "Building", "Category", "Description", "Amount (KES)"];
  const rows = expenses.map((e) => ({
    Date: e.incurred_on,
    Building: e.building?.name ?? "",
    Category: e.category,
    Description: e.description,
    "Amount (KES)": e.amount,
  }));

  return generateExcel({
    sheetName: "Expenses",
    filename: `expenses_${new Date().toISOString().split("T")[0]}.xlsx`,
    headers,
    rows,
  });
}

/**
 * Generate Excel for tenancy balances.
 */
export function generateBalancesExport(
  balances: Array<{
    tenancy_id: string;
    balance: number;
    tenancy?: {
      unit?: { label: string } | null;
      tenant?: { full_name: string } | null;
      rent_amount?: number;
    } | null;
  }>,
): Buffer {
  const headers = ["Unit", "Tenant", "Monthly Rent (KES)", "Balance (KES)", "Status"];
  const rows = balances.map((b) => ({
    Unit: b.tenancy?.unit?.label ?? "",
    Tenant: b.tenancy?.tenant?.full_name ?? "",
    "Monthly Rent (KES)": b.tenancy?.rent_amount ?? 0,
    "Balance (KES)": b.balance,
    Status: b.balance > 0 ? "Owing" : "Paid",
  }));

  return generateExcel({
    sheetName: "Balances",
    filename: `balances_${new Date().toISOString().split("T")[0]}.xlsx`,
    headers,
    rows,
  });
}
