"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { maintenanceRequestSchema } from "@/features/expenses/schemas";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export async function createMaintenanceRequest(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = maintenanceRequestSchema.safeParse({
    unit_id: formData.get("unit_id") || null,
    tenancy_id: formData.get("tenancy_id") || null,
    title: formData.get("title"),
    description: formData.get("description") || null,
    priority: formData.get("priority"),
    estimated_cost: formData.get("estimated_cost") ? Number(formData.get("estimated_cost")) : null,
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

  const { error } = await supabase.from("maintenance_requests").insert({
    landlord_id: landlordId,
    unit_id: parsed.data.unit_id,
    tenancy_id: parsed.data.tenancy_id,
    title: parsed.data.title,
    description: parsed.data.description,
    priority: parsed.data.priority,
    estimated_cost: parsed.data.estimated_cost,
    reported_by: user.id,
  });

  if (error) {
    return { error: "Could not create maintenance request" };
  }

  revalidatePath("/maintenance");
  return { success: true, message: "Maintenance request created" };
}

export async function updateMaintenanceStatus(
  requestId: string,
  status: "open" | "in_progress" | "completed" | "cancelled",
  actualCost?: number,
): Promise<ActionState> {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) {
    return { error: "No landlord account found" };
  }

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const updateData: {
    status: string;
    completed_at?: string;
    actual_cost?: number;
  } = { status };
  if (status === "completed") {
    updateData.completed_at = new Date().toISOString();
    if (actualCost !== undefined) {
      updateData.actual_cost = actualCost;
    }
  }

  const { error } = await supabase
    .from("maintenance_requests")
    .update(updateData)
    .eq("id", requestId)
    .eq("landlord_id", landlordId);

  if (error) {
    return { error: "Could not update maintenance request" };
  }

  revalidatePath("/maintenance");
  return { success: true };
}

export async function listMaintenanceRequests() {
  const user = await requireSessionUser();
  if (!user.landlordIds.length) return [];

  const supabase = await createClient();
  const landlordId = user.landlordIds[0];

  const { data } = await supabase
    .from("maintenance_requests")
    .select("*, unit:units(label), tenancy:tenancies(unit:units(label))")
    .eq("landlord_id", landlordId)
    .order("created_at", { ascending: false });

  return data ?? [];
}
