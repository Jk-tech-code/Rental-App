"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionState } from "./action-state";
import { createLandlordSchema, inviteMemberSchema, loginSchema } from "./schemas";

import { requireSuperAdmin } from "@/lib/auth";
import { getSupabaseAdminEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

function fieldErrors(error: z.ZodError): ActionState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export async function login(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Invalid email or password" };

  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createLandlord(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireSuperAdmin();

  const parsed = createLandlordSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: landlord, error } = await supabase
    .from("landlords")
    .insert({
      name: parsed.data.name,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
    })
    .select("id")
    .single();
  if (error) return { error: "Could not create landlord" };

  // The creator works with this landlord in the app; RLS still governs access.
  await supabase.from("landlord_members").insert({
    landlord_id: landlord.id,
    user_id: admin.id,
    role: "landlord",
  });

  revalidatePath("/admin");
  return { success: true };
}

export async function inviteMember(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireSuperAdmin();

  const parsed = inviteMemberSchema.safeParse({
    landlordId: formData.get("landlordId"),
    email: formData.get("email"),
    role: formData.get("role"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { url, secretKey, appUrl } = getSupabaseAdminEnv();
  const adminClient = createSupabaseClient<Database>(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
    redirectTo: `${appUrl}/login`,
    data: { full_name: parsed.data.fullName ?? "" },
  });
  if (error) return { error: "Could not invite user" };

  const userId = data.user.id;
  const supabase = await createClient();
  const { error: profileError } = await supabase.from("profiles").insert({
    id: userId,
    full_name: parsed.data.fullName ?? null,
  });
  if (profileError) {
    await adminClient.auth.admin.deleteUser(userId);
    return { error: "Could not save the user profile" };
  }

  const { error: memberError } = await supabase.from("landlord_members").insert({
    landlord_id: parsed.data.landlordId,
    user_id: userId,
    role: parsed.data.role,
  });
  if (memberError) {
    await supabase.from("profiles").delete().eq("id", userId);
    await adminClient.auth.admin.deleteUser(userId);
    return { error: "Could not assign the user to the landlord" };
  }

  revalidatePath("/admin");
  return { success: true };
}
