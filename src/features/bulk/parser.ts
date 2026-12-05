import { parse } from "csv-parse/sync";
import { z } from "zod";

export interface ImportRow {
  building: string;
  unit_label: string;
  unit_type?: string;
  default_rent: number;
  tenant_name: string;
  phone?: string;
  start_date: string;
  rent_amount: number;
  due_day: number;
}

export interface RowError {
  row: number;
  messages: string[];
}

const importRowSchema = z.object({
  building: z.string().trim().min(1, "Building is required"),
  unit_label: z.string().trim().min(1, "Unit label is required"),
  unit_type: z.string().trim().optional(),
  default_rent: z.coerce.number().int().min(0, "Rent must be a non-negative integer"),
  tenant_name: z.string().trim().min(1, "Tenant name is required"),
  phone: z.string().trim().optional(),
  start_date: z.iso.date(),
  rent_amount: z.coerce.number().int().min(0, "Rent amount must be a non-negative integer"),
  due_day: z.coerce.number().int().min(1).max(31, "Due day must be 1-31"),
});

export function validateImportRows(inputs: ImportRow[]): {
  rows: ImportRow[];
  errors: RowError[];
} {
  const rows: ImportRow[] = [];
  const errors: RowError[] = [];

  inputs.forEach((input, index) => {
    const result = importRowSchema.safeParse(input);
    if (result.success) {
      rows.push(result.data);
    } else {
      errors.push({
        row: index + 1,
        messages: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      });
    }
  });

  return { rows, errors };
}

/** Parses a CSV upload into raw rows. CSV only — see the security ruling in docs. */
export async function parseImportFile(buffer: Buffer, filename: string): Promise<ImportRow[]> {
  if (!filename.toLowerCase().endsWith(".csv")) {
    throw new Error("Unsupported file type: upload a CSV file");
  }

  const records = parse(buffer.toString("utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_quotes: true,
    relax_column_count: true,
  }) as Record<string, string>[];

  return records.map((record) => ({
    building: record.building ?? "",
    unit_label: record.unit_label ?? "",
    unit_type: record.unit_type || undefined,
    default_rent: record.default_rent ? Number(record.default_rent) : NaN,
    tenant_name: record.tenant_name ?? "",
    phone: record.phone || undefined,
    start_date: record.start_date ?? "",
    rent_amount: record.rent_amount ? Number(record.rent_amount) : NaN,
    due_day: record.due_day ? Number(record.due_day) : NaN,
  }));
}
