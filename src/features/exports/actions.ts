"use server";

import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  generateBalancesExport,
  generateExpensesExport,
  generatePaymentsExport,
} from "@/lib/excel";

/**
 * Export payment history as Excel.
 */
export async function exportPayments(): Promise<{
  success: boolean;
  data?: string;
  error?: string;
}> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { success: false, error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data: payments } = await supabase
    .from("payments")
    .select(
      "id, amount, method, reference, paid_on, tenancy:tenancies(unit:units(label), tenant:tenants(full_name))",
    )
    .eq("landlord_id", landlordId)
    .is("voided_at", null)
    .order("paid_on", { ascending: false });

  if (!payments || payments.length === 0) {
    return { success: false, error: "No payments to export" };
  }

  const buffer = generatePaymentsExport(payments as Parameters<typeof generatePaymentsExport>[0]);

  // Convert to base64 for client download
  const base64 = buffer.toString("base64");
  return { success: true, data: base64 };
}

/**
 * Export expenses as Excel.
 */
export async function exportExpenses(): Promise<{
  success: boolean;
  data?: string;
  error?: string;
}> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { success: false, error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data: expenses } = await supabase
    .from("expenses")
    .select("id, category, description, amount, incurred_on, building:buildings(name)")
    .eq("landlord_id", landlordId)
    .order("incurred_on", { ascending: false });

  if (!expenses || expenses.length === 0) {
    return { success: false, error: "No expenses to export" };
  }

  const buffer = generateExpensesExport(expenses as Parameters<typeof generateExpensesExport>[0]);
  const base64 = buffer.toString("base64");
  return { success: true, data: base64 };
}

/**
 * Export tenancy balances as Excel.
 */
export async function exportBalances(): Promise<{
  success: boolean;
  data?: string;
  error?: string;
}> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { success: false, error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data: balances } = await supabase
    .from("tenancy_balances")
    .select(
      "tenancy_id, balance, tenancy:tenancies(unit:units(label), tenant:tenants(full_name), rent_amount)",
    )
    .eq("landlord_id", landlordId)
    .gt("balance", 0)
    .order("balance", { ascending: false });

  if (!balances || balances.length === 0) {
    return { success: false, error: "No outstanding balances to export" };
  }

  const buffer = generateBalancesExport(balances as Parameters<typeof generateBalancesExport>[0]);
  const base64 = buffer.toString("base64");
  return { success: true, data: base64 };
}
