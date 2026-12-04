import { requireSessionUser } from "@/lib/auth";
import type { PaymentStatus } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { computeBalance, paymentStatus } from "@/features/payments/balance";
import { getArrears } from "@/features/payments/queries";

export interface DashboardSummary {
  expected: number;
  collected: number;
  arrears: number;
}

export async function getDashboardSummary(period: string): Promise<DashboardSummary> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return { expected: 0, collected: 0, arrears: 0 };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("building_month_summary")
    .select("expected, collected, arrears")
    .eq("landlord_id", user.landlordIds[0])
    .eq("period", period);
  if (error) throw new Error(error.message);

  return (data ?? []).reduce<DashboardSummary>(
    (sum, row) => ({
      expected: sum.expected + (row.expected ?? 0),
      collected: sum.collected + (row.collected ?? 0),
      arrears: Math.max(0, sum.arrears + (row.arrears ?? 0)),
    }),
    { expected: 0, collected: 0, arrears: 0 },
  );
}

export interface UnitListItem {
  id: string;
  label: string;
  status: PaymentStatus | "vacant";
  tenant_name: string | null;
  rent_amount: number;
  balance: number;
}

export async function getUnitsList(period: string): Promise<UnitListItem[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];
  const [year, month] = period.split("-").map(Number);
  const nextMonth = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);

  const [unitsResult, tenanciesResult, chargesResult, paymentsResult] = await Promise.all([
    supabase.from("units").select("id, label, status, default_rent").eq("landlord_id", landlordId),
    supabase
      .from("tenancies")
      .select("id, unit_id, tenant:tenants(full_name)")
      .eq("landlord_id", landlordId)
      .eq("status", "active"),
    supabase
      .from("charges")
      .select("tenancy_id, amount")
      .eq("landlord_id", landlordId)
      .eq("period", period)
      .eq("type", "rent"),
    supabase
      .from("payments")
      .select("tenancy_id, amount, voided_at, paid_on")
      .eq("landlord_id", landlordId)
      .gte("paid_on", period)
      .lt("paid_on", nextMonth),
  ]);

  for (const result of [unitsResult, tenanciesResult, chargesResult, paymentsResult]) {
    if (result.error) throw new Error(result.error.message);
  }

  const tenancies = (tenanciesResult.data ?? []) as Array<{
    id: string;
    unit_id: string;
    tenant: { full_name: string } | null;
  }>;
  const chargesByTenancy = new Map<string, Array<{ amount: number }>>();
  for (const row of (chargesResult.data ?? []) as Array<{ tenancy_id: string; amount: number }>) {
    const list = chargesByTenancy.get(row.tenancy_id) ?? [];
    list.push({ amount: row.amount });
    chargesByTenancy.set(row.tenancy_id, list);
  }
  const paymentsByTenancy = new Map<string, Array<{ amount: number; voided_at: string | null }>>();
  for (const row of (paymentsResult.data ?? []) as Array<{
    tenancy_id: string;
    amount: number;
    voided_at: string | null;
  }>) {
    const list = paymentsByTenancy.get(row.tenancy_id) ?? [];
    list.push({ amount: row.amount, voided_at: row.voided_at });
    paymentsByTenancy.set(row.tenancy_id, list);
  }

  return (unitsResult.data ?? []).map((unit) => {
    const tenancy = tenancies.find((candidate) => candidate.unit_id === unit.id);
    if (!tenancy || unit.status !== "occupied") {
      return {
        id: unit.id,
        label: unit.label,
        status: "vacant" as const,
        tenant_name: null,
        rent_amount: unit.default_rent,
        balance: 0,
      };
    }

    const charges = chargesByTenancy.get(tenancy.id) ?? [];
    const payments = paymentsByTenancy.get(tenancy.id) ?? [];
    const balance = computeBalance(charges, payments);
    const paid = payments
      .filter((payment) => !payment.voided_at)
      .reduce((sum, payment) => sum + payment.amount, 0);

    return {
      id: unit.id,
      label: unit.label,
      status: paymentStatus(balance, paid),
      tenant_name: tenancy.tenant?.full_name ?? null,
      rent_amount: unit.default_rent,
      balance,
    };
  });
}

export interface OwingMostItem {
  tenant_name: string;
  unit_label: string;
  days_late: number;
  balance: number;
}

export async function getOwingMost(period: string, asOf: string): Promise<OwingMostItem[]> {
  const arrears = await getArrears(period, asOf);
  return arrears.map((item) => ({
    tenant_name: item.tenant_name,
    unit_label: item.unit_label,
    days_late: item.days_late,
    balance: item.balance,
  }));
}
