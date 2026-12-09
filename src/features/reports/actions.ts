"use server";

import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import type { YearlyRollup } from "./schemas";

/**
 * Get yearly financial rollup for a landlord.
 */
export async function getYearlyRollup(year: number): Promise<YearlyRollup | null> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return null;

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;

  // Get payments for the year
  const { data: payments } = await supabase
    .from("payments")
    .select("amount, paid_on")
    .eq("landlord_id", landlordId)
    .gte("paid_on", startDate)
    .lte("paid_on", endDate)
    .is("voided_at", null);

  // Get charges (expected rent) for the year
  const { data: charges } = await supabase
    .from("charges")
    .select("amount, period")
    .eq("landlord_id", landlordId)
    .eq("type", "rent")
    .gte("period", startDate)
    .lte("period", endDate);

  // Get expenses for the year
  const { data: expenses } = await supabase
    .from("expenses")
    .select("amount, category, incurred_on")
    .eq("landlord_id", landlordId)
    .gte("incurred_on", startDate)
    .lte("incurred_on", endDate);

  // Calculate totals
  const totalExpected = (charges ?? []).reduce((sum, c) => sum + c.amount, 0);
  const totalCollected = (payments ?? []).reduce((sum, p) => sum + p.amount, 0);
  const totalExpenses = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0);
  const netIncome = totalCollected - totalExpenses;
  const collectionRate = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

  // Monthly breakdown
  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
    const monthEnd = new Date(year, month, 0).toISOString().split("T")[0];

    const monthPayments = (payments ?? [])
      .filter((p) => p.paid_on >= monthStart && p.paid_on <= monthEnd)
      .reduce((sum, p) => sum + p.amount, 0);

    const monthCharges = (charges ?? [])
      .filter((c) => c.period >= monthStart && c.period <= monthEnd)
      .reduce((sum, c) => sum + c.amount, 0);

    const monthExpenses = (expenses ?? [])
      .filter((e) => e.incurred_on >= monthStart && e.incurred_on <= monthEnd)
      .reduce((sum, e) => sum + e.amount, 0);

    return {
      month,
      expected: monthCharges,
      collected: monthPayments,
      expenses: monthExpenses,
    };
  });

  // Top expense categories
  const categoryTotals = new Map<string, number>();
  (expenses ?? []).forEach((e) => {
    categoryTotals.set(e.category, (categoryTotals.get(e.category) ?? 0) + e.amount);
  });

  const topExpenseCategories = Array.from(categoryTotals.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return {
    year,
    totalExpected,
    totalCollected,
    totalExpenses,
    netIncome,
    collectionRate,
    monthlyData,
    topExpenseCategories,
  };
}

/**
 * Get available years with data.
 */
export async function getAvailableYears(): Promise<number[]> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  // Get earliest payment date
  const { data: earliestPayment } = await supabase
    .from("payments")
    .select("paid_on")
    .eq("landlord_id", landlordId)
    .order("paid_on", { ascending: true })
    .limit(1);

  if (!earliestPayment?.length) return [];

  const startYear = new Date(earliestPayment[0].paid_on).getFullYear();
  const currentYear = new Date().getFullYear();

  return Array.from({ length: currentYear - startYear + 1 }, (_, i) => startYear + i).reverse();
}
