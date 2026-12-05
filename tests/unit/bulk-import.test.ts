import { describe, expect, it } from "vitest";

import { parseImportFile, validateImportRows, type ImportRow } from "@/features/bulk/parser";

const validRow: ImportRow = {
  building: "Pilot Building",
  unit_label: "U1",
  unit_type: "bedsitter",
  default_rent: 10000,
  tenant_name: "Amina Otieno",
  phone: "0712345678",
  start_date: "2026-01-01",
  rent_amount: 10000,
  due_day: 5,
};

describe("validateImportRows", () => {
  it("accepts a valid row", () => {
    const result = validateImportRows([validRow]);
    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(1);
  });

  it("reports errors with row numbers", () => {
    const result = validateImportRows([
      validRow,
      { ...validRow, default_rent: -5000, due_day: 32 },
    ]);
    expect(result.rows).toHaveLength(1);
    expect(result.errors[0].row).toBe(2);
    expect(result.errors[0].messages.join(" ")).toMatch(/rent|due day/i);
  });

  it("rejects a non-integer money amount", () => {
    const result = validateImportRows([{ ...validRow, rent_amount: 12.5 }]);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("parseImportFile", () => {
  it("parses a CSV file with headers", async () => {
    const csv = [
      "building,unit_label,unit_type,default_rent,tenant_name,phone,start_date,rent_amount,due_day",
      "Pilot Building,U1,bedsitter,10000,Amina Otieno,0712345678,2026-01-01,10000,5",
    ].join("\n");
    const buffer = Buffer.from(csv);
    const rows = await parseImportFile(buffer, "units.csv");
    expect(rows).toHaveLength(1);
    expect(rows[0].tenant_name).toBe("Amina Otieno");
  });

  it("rejects unsupported file types", async () => {
    await expect(parseImportFile(Buffer.from("x"), "units.txt")).rejects.toThrow(/unsupported/i);
  });
});
