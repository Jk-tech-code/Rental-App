import { requireSessionUser } from "@/lib/auth";
import type { PaymentStatus } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

import { daysLate, paymentStatus } from "./balance";

type TenancyRow = {
  id: string;
  rent_amount: number;
  due_day: number;
  start_date: string;
  unit?: { label: string } | null;
  tenant?: { full_name: string } | null;
};

type PaymentRow = {
  id: string;
  amount: number;
  method: string;
  reference: string | null;
  paid_on: string;
  voided_at: string | null;
  tenancy?: {
    tenant?: { full_name: string } | null;
    unit?: { label: string } | null;
  } | null;
};

export interface ArrearsItem {
  tenancy_id: string;
  tenant_name: string;
  unit_label: string;
  rent_amount: number;
  balance: number;
  due_day: number;
  days_late: number;
  status: PaymentStatus;
}

export async function getArrears(period: string, asOf: string): Promise<ArrearsItem[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data: balances, error: balanceError } = await supabase
    .from("tenancy_balances")
    .select("tenancy_id, balance, total_paid")
    .eq("landlord_id", landlordId)
    .gt("balance", 0);
  if (balanceError) throw new Error(balanceError.message);

  const tenancyIds = (balances ?? []).map((row) => row.tenancy_id);
  if (tenancyIds.length === 0) return [];

  const { data: tenancies, error: tenancyError } = await supabase
    .from("tenancies")
    .select(
      `id, rent_amount, due_day, start_date,
       unit:units(label),
       tenant:tenants(full_name)`,
    )
    .eq("landlord_id", landlordId)
    .eq("status", "active")
    .in("id", tenancyIds);
  if (tenancyError) throw new Error(tenancyError.message);

  const balanceById = new Map(
    (balances ?? []).map((row) => [
      row.tenancy_id,
      { balance: row.balance ?? 0, paid: row.total_paid ?? 0 },
    ]),
  );

  return ((tenancies ?? []) as TenancyRow[])
    .map((row) => {
      const entry = balanceById.get(row.id) ?? { balance: 0, paid: 0 };
      const dueDate = `${period.slice(0, 7)}-${String(row.due_day).padStart(2, "0")}`;
      return {
        tenancy_id: row.id,
        tenant_name: row.tenant?.full_name ?? "Unknown",
        unit_label: row.unit?.label ?? "",
        rent_amount: row.rent_amount,
        balance: entry.balance,
        due_day: row.due_day,
        days_late: daysLate(dueDate, asOf),
        status: paymentStatus(entry.balance, entry.paid),
      };
    })
    .sort((a, b) => b.balance - a.balance);
}

export interface RecentPayment {
  id: string;
  amount: number;
  method: string;
  reference: string | null;
  paid_on: string;
  voided_at: string | null;
  tenant_name: string;
  unit_label: string;
}

export async function getRecentPayments(limit = 20): Promise<RecentPayment[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .select(
      `id, amount, method, reference, paid_on, voided_at,
       tenancy:tenancies!inner(
         tenant:tenants(full_name),
         unit:units(label)
       )`,
    )
    .eq("landlord_id", user.landlordIds[0])
    .order("paid_on", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return ((data ?? []) as PaymentRow[]).map((row) => ({
    id: row.id,
    amount: row.amount,
    method: row.method,
    reference: row.reference,
    paid_on: row.paid_on,
    voided_at: row.voided_at,
    tenant_name: row.tenancy?.tenant?.full_name ?? "Unknown",
    unit_label: row.tenancy?.unit?.label ?? "",
  }));
}

export interface TenancyOption {
  id: string;
  label: string;
  tenant_name: string;
  rent_amount: number;
}

export async function getTenancyOptions(): Promise<TenancyOption[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tenancies")
    .select("id, rent_amount, unit:units(label), tenant:tenants(full_name)")
    .eq("landlord_id", user.landlordIds[0])
    .eq("status", "active");

  if (error) throw new Error(error.message);

  return ((data ?? []) as TenancyRow[]).map((row) => ({
    id: row.id,
    label: row.unit?.label ?? "",
    tenant_name: row.tenant?.full_name ?? "Unknown",
    rent_amount: row.rent_amount,
  }));
}
