"use server";

import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { computeBalance, paymentStatus } from "@/features/payments/balance";
import { generateStatementPdf } from "./pdf";
import { generateMriSummary } from "./mri";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

const statementSchema = z.object({
  period: z.string().regex(/^\d{4}-\d{2}$/),
  buildingId: z.string().uuid().optional(),
});

export async function generateStatement(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState & { pdfs?: Array<{ buildingName: string; pdf: string }> }> {
  const parsed = statementSchema.safeParse({
    period: formData.get("period"),
    buildingId: formData.get("buildingId") || undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (!user.landlordIds.length) return { error: "No landlord association found" };

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];
  const { period, buildingId } = parsed.data;

  // Fetch building info
  let buildingQuery = supabase.from("buildings").select("id, name").eq("landlord_id", landlordId);
  if (buildingId) buildingQuery = buildingQuery.eq("id", buildingId);
  const { data: buildings, error: buildingError } = await buildingQuery;
  if (buildingError) return { error: "Could not load buildings" };

  // Fetch tenancies with charges and payments for the period
  const [year, month] = period.split("-").map(Number);
  const nextMonth = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);

  const { data: units, error: unitsError } = await supabase
    .from("units")
    .select("id, label, status, default_rent, building_id")
    .eq("landlord_id", landlordId);
  if (unitsError) return { error: "Could not load units" };

  const { data: tenancies, error: tenanciesError } = await supabase
    .from("tenancies")
    .select(`id, unit_id, tenant:tenants(full_name), rent_amount, due_day, status`)
    .eq("landlord_id", landlordId)
    .eq("status", "active");
  if (tenanciesError) return { error: "Could not load tenancies" };

  const { data: charges, error: chargesError } = await supabase
    .from("charges")
    .select("tenancy_id, amount, type, description")
    .eq("landlord_id", landlordId)
    .eq("period", period);
  if (chargesError) return { error: "Could not load charges" };

  const { data: payments, error: paymentsError } = await supabase
    .from("payments")
    .select("tenancy_id, amount, voided_at, paid_on")
    .eq("landlord_id", landlordId)
    .gte("paid_on", period)
    .lt("paid_on", nextMonth);
  if (paymentsError) return { error: "Could not load payments" };

  // Fetch water bills for the period
  const { data: waterBills } = await supabase
    .from("water_bills")
    .select("building_id, period, total_amount, split_method")
    .eq("landlord_id", landlordId)
    .eq("period", period);

  // Build statement data per building
  const chargesByTenancy = new Map<string, Array<{ amount: number; type: string }>>();
  for (const c of (charges ?? []) as Array<{
    tenancy_id: string;
    amount: number;
    type: string;
    description: string | null;
  }>) {
    const list = chargesByTenancy.get(c.tenancy_id) ?? [];
    list.push({ amount: c.amount, type: c.type });
    chargesByTenancy.set(c.tenancy_id, list);
  }
  const paymentsByTenancy = new Map<string, Array<{ amount: number; voided_at: string | null }>>();
  for (const p of (payments ?? []) as Array<{
    tenancy_id: string;
    amount: number;
    voided_at: string | null;
  }>) {
    const list = paymentsByTenancy.get(p.tenancy_id) ?? [];
    list.push({ amount: p.amount, voided_at: p.voided_at });
    paymentsByTenancy.set(p.tenancy_id, list);
  }

  const statements: Array<{
    buildingName: string;
    period: string;
    expected: number;
    collected: number;
    arrears: number;
    units: Array<{
      label: string;
      tenantName: string;
      rentAmount: number;
      balance: number;
      status: "paid" | "partial" | "unpaid" | "vacant";
    }>;
    water: {
      method: string;
      totalAmount: number;
      perUnit: number;
      entries: Array<{ label: string; amount: number }>;
    };
  }> = [];
  for (const building of buildings ?? []) {
    if (buildingId && building.id !== buildingId) continue;

    const buildingUnits = (units ?? []).filter((u) => u.building_id === building.id);
    const buildingTenancies = (tenancies ?? []).filter((t) =>
      buildingUnits.some((u) => u.id === t.unit_id),
    );

    const unitsData = buildingTenancies.map((tenancy) => {
      const unit = buildingUnits.find((u) => u.id === tenancy.unit_id);
      const charges = chargesByTenancy.get(tenancy.id) ?? [];
      const payments = paymentsByTenancy.get(tenancy.id) ?? [];
      const balance = computeBalance(charges, payments);
      const paid = payments.filter((p) => !p.voided_at).reduce((sum, p) => sum + p.amount, 0);
      return {
        label: unit?.label ?? "",
        tenantName: tenancy.tenant?.full_name ?? "Unknown",
        rentAmount: tenancy.rent_amount,
        balance,
        status: paymentStatus(balance, paid) as "paid" | "partial" | "unpaid" | "vacant",
      };
    });

    // Water charges for this building
    const waterBill = (waterBills ?? []).find((wb) => wb.building_id === building.id);
    let waterData: {
      method: string;
      totalAmount: number;
      perUnit: number;
      entries: Array<{ label: string; amount: number }>;
    } = { method: "N/A", totalAmount: 0, perUnit: 0, entries: [] };
    if (waterBill) {
      const occupiedUnits = buildingUnits.filter((u) => u.status === "occupied");
      const perUnit = waterBill.total_amount / (occupiedUnits.length || 1);
      waterData = {
        method: waterBill.split_method,
        totalAmount: waterBill.total_amount,
        perUnit,
        entries: occupiedUnits.map((u) => ({
          label: u.label,
          amount: Math.round(perUnit),
        })) as Array<{ label: string; amount: number }>,
      };
    }

    // Compute totals for MRI summary
    const expected = unitsData.reduce((sum, u) => sum + u.rentAmount, 0);
    const collected = unitsData.reduce((sum, u) => sum + (u.rentAmount - u.balance), 0);
    const arrears = unitsData.reduce((sum, u) => sum + Math.max(0, u.balance), 0);

    statements.push({
      buildingName: building.name,
      period,
      expected,
      collected,
      arrears,
      units: unitsData,
      water: waterData,
    });
  }

  // Generate PDFs
  const pdfs: Array<{ buildingName: string; pdf: string }> = [];
  for (const s of statements) {
    const pdfBuffer = await generateStatementPdf(s);
    pdfs.push({ buildingName: s.buildingName, pdf: pdfBuffer.toString("base64") });
  }

  return { success: true, pdfs };
}

export async function generateMri(
  _state: ActionState,
  formData: FormData,
): Promise<
  ActionState & {
    mri?: {
      grossRent: number;
      taxAmount: number;
      taxRate: number;
      period: string;
      filingDeadline: string;
      disclaimer: string;
    };
  }
> {
  const parsed = statementSchema.safeParse({
    period: formData.get("period"),
    buildingId: formData.get("buildingId") || undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const user = await requireSessionUser();
  if (!user.landlordIds.length) return { error: "No landlord association found" };

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];
  const { period } = parsed.data;

  // Get total rent collected for the period
  const [year, month] = period.split("-").map(Number);
  const nextMonth = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);

  const { data: payments } = await supabase
    .from("payments")
    .select("amount")
    .eq("landlord_id", landlordId)
    .gte("paid_on", period)
    .lt("paid_on", nextMonth)
    .is("voided_at", null);

  const grossRent = (payments ?? []).reduce((sum, p) => sum + p.amount, 0);

  const mri = generateMriSummary({ grossRent, taxRate: 0.075, period });

  return { success: true, mri };
}

export async function listStatementPeriods(): Promise<
  Array<{ period: string; buildingCount: number }>
> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data } = await supabase
    .from("charges")
    .select("period")
    .eq("landlord_id", landlordId)
    .eq("type", "rent");

  const periodCounts = new Map<string, number>();
  for (const row of (data ?? []) as Array<{ period: string }>) {
    periodCounts.set(row.period, (periodCounts.get(row.period) ?? 0) + 1);
  }

  return Array.from(periodCounts.entries())
    .map(([period, count]) => ({ period, buildingCount: count }))
    .sort((a, b) => b.period.localeCompare(a.period));
}
