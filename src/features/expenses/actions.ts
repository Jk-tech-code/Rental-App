"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { expenseSchema } from "./schemas";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export async function recordExpense(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = expenseSchema.safeParse({
    building_id: formData.get("building_id") || null,
    category: formData.get("category"),
    description: formData.get("description"),
    amount: Number(formData.get("amount")),
    incurred_on: formData.get("incurred_on"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { error } = await supabase.from("expenses").insert({
    landlord_id: landlordId,
    building_id: parsed.data.building_id,
    category: parsed.data.category,
    description: parsed.data.description,
    amount: parsed.data.amount,
    incurred_on: parsed.data.incurred_on,
    recorded_by: user.id,
  });

  if (error) {
    return { error: "Could not record expense" };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { success: true, message: "Expense recorded" };
}

export async function listExpenses() {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data } = await supabase
    .from("expenses")
    .select("*, building:buildings(name)")
    .eq("landlord_id", landlordId)
    .order("incurred_on", { ascending: false });

  return data ?? [];
}

export async function deleteExpense(expenseId: string): Promise<ActionState> {
  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord can delete expenses" };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("expenses").delete().eq("id", expenseId);

  if (error) {
    return { error: "Could not delete expense" };
  }

  revalidatePath("/expenses");
  return { success: true };
}
