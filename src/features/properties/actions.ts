"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import {
  createBuildingSchema,
  updateBuildingSchema,
  createUnitSchema,
  updateUnitSchema,
  createTenantSchema,
  updateTenantSchema,
  createTenancySchema,
  updateTenancySchema,
} from "./schemas";

import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

async function getUserLandlordId(): Promise<{ landlordId: string | null; userRole: string }> {
  const user = await requireSessionUser();
  // super_admin may not have landlordIds; landlordId will be null and resolved from resource
  const landlordId = user.landlordIds.length ? user.landlordIds[0] : null;
  return { landlordId, userRole: user.role ?? "caretaker" };
}

async function assertLandlordAccess(
  landlordId: string | null,
  userRole: string,
  resourceLandlordId?: string,
) {
  if (userRole !== "super_admin" && userRole !== "landlord") {
    throw new Error("Only landlords and super admins can manage buildings");
  }
  if (userRole === "landlord") {
    const user = await requireSessionUser();
    const effectiveLandlordId = landlordId ?? resourceLandlordId;
    if (!effectiveLandlordId || !user.landlordIds.includes(effectiveLandlordId)) {
      throw new Error("Not authorized for this landlord");
    }
  }
}

export async function createBuilding(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createBuildingSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location") || "",
    water_mode: formData.get("water_mode"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { landlordId, userRole } = await getUserLandlordId();
  try {
    await assertLandlordAccess(landlordId, userRole);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Not authorized" };
  }

  const supabase = await createClient();
  // For super_admin, allow specifying landlord_id in form; otherwise use user's landlordId
  const effectiveLandlordId =
    userRole === "super_admin" && formData.get("landlord_id")
      ? String(formData.get("landlord_id"))
      : landlordId;

  if (!effectiveLandlordId) {
    return { error: "Landlord ID is required" };
  }

  const { error } = await supabase
    .from("buildings")
    .insert({
      landlord_id: effectiveLandlordId,
      name: parsed.data.name,
      location: parsed.data.location || null,
      water_mode: parsed.data.water_mode,
    })
    .select()
    .single();

  if (error) return { error: "Could not create building" };

  revalidatePath("/buildings");
  return { success: true };
}

export async function updateBuilding(
  id: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateBuildingSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location") || "",
    water_mode: formData.get("water_mode"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: building } = await supabase
    .from("buildings")
    .select("landlord_id")
    .eq("id", id)
    .single();
  if (!building) return { error: "Building not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  try {
    await assertLandlordAccess(landlordId, userRole, building.landlord_id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Not authorized" };
  }

  const { error } = await supabase
    .from("buildings")
    .update({
      name: parsed.data.name,
      location: parsed.data.location || null,
      water_mode: parsed.data.water_mode,
    })
    .eq("id", id);

  if (error) return { error: "Could not update building" };

  revalidatePath("/buildings");
  return { success: true };
}

export async function deleteBuilding(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: building } = await supabase
    .from("buildings")
    .select("landlord_id")
    .eq("id", id)
    .single();
  if (!building) return { error: "Building not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  try {
    await assertLandlordAccess(landlordId, userRole, building.landlord_id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Not authorized" };
  }

  const { error } = await supabase.from("buildings").delete().eq("id", id);
  if (error) return { error: "Could not delete building" };

  revalidatePath("/buildings");
  return { success: true };
}

export async function createUnit(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createUnitSchema.safeParse({
    buildingId: formData.get("buildingId"),
    label: formData.get("label"),
    unit_type: formData.get("unit_type") || "",
    default_rent: Number(formData.get("default_rent")),
    status: formData.get("status"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: building } = await supabase
    .from("buildings")
    .select("landlord_id")
    .eq("id", parsed.data.buildingId)
    .single();
  if (!building) return { error: "Building not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && building.landlord_id !== landlordId) {
    return { error: "Not authorized for this building" };
  }

  const { error } = await supabase.from("units").insert({
    landlord_id: building.landlord_id,
    building_id: parsed.data.buildingId,
    label: parsed.data.label,
    unit_type: parsed.data.unit_type || null,
    default_rent: parsed.data.default_rent,
    status: parsed.data.status,
  });

  if (error) return { error: "Could not create unit" };

  revalidatePath("/units");
  return { success: true };
}

export async function updateUnit(
  id: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateUnitSchema.safeParse({
    buildingId: formData.get("buildingId"),
    label: formData.get("label"),
    unit_type: formData.get("unit_type") || "",
    default_rent: Number(formData.get("default_rent")),
    status: formData.get("status"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: unit } = await supabase
    .from("units")
    .select("landlord_id, building_id")
    .eq("id", id)
    .single();
  if (!unit) return { error: "Unit not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && unit.landlord_id !== landlordId) {
    return { error: "Not authorized for this unit" };
  }

  let buildingId = unit.building_id;
  if (parsed.data.buildingId) {
    const { data: building } = await supabase
      .from("buildings")
      .select("landlord_id")
      .eq("id", parsed.data.buildingId)
      .single();
    if (!building) return { error: "Building not found" };
    if (userRole !== "super_admin" && building.landlord_id !== landlordId) {
      return { error: "Not authorized for this building" };
    }
    buildingId = parsed.data.buildingId;
  }

  const { error } = await supabase
    .from("units")
    .update({
      building_id: buildingId,
      label: parsed.data.label,
      unit_type: parsed.data.unit_type || null,
      default_rent: parsed.data.default_rent,
      status: parsed.data.status,
    })
    .eq("id", id);

  if (error) return { error: "Could not update unit" };

  revalidatePath("/units");
  return { success: true };
}

export async function deleteUnit(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: unit } = await supabase.from("units").select("landlord_id").eq("id", id).single();
  if (!unit) return { error: "Unit not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && unit.landlord_id !== landlordId) {
    return { error: "Not authorized for this unit" };
  }

  const { error } = await supabase.from("units").delete().eq("id", id);
  if (error) return { error: "Could not delete unit" };

  revalidatePath("/units");
  return { success: true };
}

export async function createTenant(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createTenantSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") || "",
    alt_phone: formData.get("alt_phone") || "",
    notes: formData.get("notes") || "",
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { landlordId, userRole } = await getUserLandlordId();
  await assertLandlordAccess(landlordId, userRole);

  if (!landlordId) return { error: "Landlord ID is required" };

  const supabase = await createClient();
  const { error } = await supabase.from("tenants").insert({
    landlord_id: landlordId,
    full_name: parsed.data.full_name,
    phone: parsed.data.phone || null,
    alt_phone: parsed.data.alt_phone || null,
    notes: parsed.data.notes || null,
  });

  if (error) return { error: "Could not create tenant" };

  revalidatePath("/tenants");
  return { success: true };
}

export async function updateTenant(
  id: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateTenantSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") || "",
    alt_phone: formData.get("alt_phone") || "",
    notes: formData.get("notes") || "",
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: tenant } = await supabase
    .from("tenants")
    .select("landlord_id")
    .eq("id", id)
    .single();
  if (!tenant) return { error: "Tenant not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && tenant.landlord_id !== landlordId) {
    return { error: "Not authorized for this tenant" };
  }

  const { error } = await supabase
    .from("tenants")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      alt_phone: parsed.data.alt_phone || null,
      notes: parsed.data.notes || null,
    })
    .eq("id", id);

  if (error) return { error: "Could not update tenant" };

  revalidatePath("/tenants");
  return { success: true };
}

export async function deleteTenant(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: tenant } = await supabase
    .from("tenants")
    .select("landlord_id")
    .eq("id", id)
    .single();
  if (!tenant) return { error: "Tenant not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && tenant.landlord_id !== landlordId) {
    return { error: "Not authorized for this tenant" };
  }

  const { error } = await supabase.from("tenants").delete().eq("id", id);
  if (error) return { error: "Could not delete tenant" };

  revalidatePath("/tenants");
  return { success: true };
}

export async function createTenancy(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = createTenancySchema.safeParse({
    unitId: formData.get("unitId"),
    tenantId: formData.get("tenantId"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date") || "",
    rent_amount: Number(formData.get("rent_amount")),
    deposit_amount: Number(formData.get("deposit_amount") || 0),
    due_day: Number(formData.get("due_day")),
    late_fee_rule: formData.get("late_fee_rule")
      ? JSON.parse(String(formData.get("late_fee_rule")))
      : null,
    status: formData.get("status"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: unit } = await supabase
    .from("units")
    .select("landlord_id, status")
    .eq("id", parsed.data.unitId)
    .single();
  if (!unit) return { error: "Unit not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (!landlordId) return { error: "Landlord ID is required" };
  try {
    await assertLandlordAccess(landlordId, userRole, unit.landlord_id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Not authorized" };
  }

  if (unit.status === "occupied") {
    return { error: "Unit is already occupied" };
  }

  const { error } = await supabase.from("tenancies").insert({
    landlord_id: landlordId,
    unit_id: parsed.data.unitId,
    tenant_id: parsed.data.tenantId,
    start_date: parsed.data.start_date,
    end_date: parsed.data.end_date || null,
    rent_amount: parsed.data.rent_amount,
    deposit_amount: parsed.data.deposit_amount,
    due_day: parsed.data.due_day,
    late_fee_rule: parsed.data.late_fee_rule,
    status: parsed.data.status,
  });

  if (error) return { error: "Could not create tenancy" };

  await supabase.from("units").update({ status: "occupied" }).eq("id", parsed.data.unitId);

  revalidatePath("/tenancies");
  revalidatePath("/units");
  return { success: true };
}

export async function updateTenancy(
  id: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateTenancySchema.safeParse({
    unitId: formData.get("unitId"),
    tenantId: formData.get("tenantId"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date") || "",
    rent_amount: Number(formData.get("rent_amount")),
    deposit_amount: Number(formData.get("deposit_amount") || 0),
    due_day: Number(formData.get("due_day")),
    late_fee_rule: formData.get("late_fee_rule")
      ? JSON.parse(String(formData.get("late_fee_rule")))
      : null,
    status: formData.get("status"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: tenancy } = await supabase
    .from("tenancies")
    .select("landlord_id, unit_id, tenant_id")
    .eq("id", id)
    .single();
  if (!tenancy) return { error: "Tenancy not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && tenancy.landlord_id !== landlordId) {
    return { error: "Not authorized for this tenancy" };
  }

  if (parsed.data.unitId && parsed.data.unitId !== tenancy.unit_id) {
    const { data: unit } = await supabase
      .from("units")
      .select("landlord_id, status")
      .eq("id", parsed.data.unitId)
      .single();
    if (!unit) return { error: "Unit not found" };
    if (unit.status === "occupied") {
      return { error: "Target unit is already occupied" };
    }
    if (userRole !== "super_admin" && unit.landlord_id !== landlordId) {
      return { error: "Not authorized for this unit" };
    }
    await supabase.from("units").update({ status: "occupied" }).eq("id", parsed.data.unitId);
    await supabase.from("units").update({ status: "vacant" }).eq("id", tenancy.unit_id);
  }

  const { error } = await supabase
    .from("tenancies")
    .update({
      unit_id: parsed.data.unitId ?? tenancy.unit_id,
      tenant_id: parsed.data.tenantId ?? tenancy.tenant_id,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date || null,
      rent_amount: parsed.data.rent_amount,
      deposit_amount: parsed.data.deposit_amount,
      due_day: parsed.data.due_day,
      late_fee_rule: parsed.data.late_fee_rule,
      status: parsed.data.status,
    })
    .eq("id", id);

  if (error) return { error: "Could not update tenancy" };

  revalidatePath("/tenancies");
  return { success: true };
}

export async function deleteTenancy(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: tenancy } = await supabase
    .from("tenancies")
    .select("landlord_id, unit_id, tenant_id")
    .eq("id", id)
    .single();
  if (!tenancy) return { error: "Tenancy not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && tenancy.landlord_id !== landlordId) {
    return { error: "Not authorized for this tenancy" };
  }

  const { error } = await supabase.from("tenancies").delete().eq("id", id);
  if (error) return { error: "Could not delete tenancy" };

  await supabase.from("units").update({ status: "vacant" }).eq("id", tenancy.unit_id);

  revalidatePath("/tenancies");
  revalidatePath("/units");
  return { success: true };
}

export async function endTenancy(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data: tenancy } = await supabase
    .from("tenancies")
    .select("landlord_id, unit_id, status")
    .eq("id", id)
    .single();
  if (!tenancy) return { error: "Tenancy not found" };

  const { landlordId, userRole } = await getUserLandlordId();
  if (userRole !== "super_admin" && tenancy.landlord_id !== landlordId) {
    return { error: "Not authorized for this tenancy" };
  }

  if (tenancy.status === "ended") {
    return { error: "Tenancy already ended" };
  }

  const { error } = await supabase
    .from("tenancies")
    .update({ status: "ended", end_date: new Date().toISOString().split("T")[0] })
    .eq("id", id);
  if (error) return { error: "Could not end tenancy" };

  await supabase.from("units").update({ status: "vacant" }).eq("id", tenancy.unit_id);

  revalidatePath("/tenancies");
  revalidatePath("/units");
  return { success: true };
}
