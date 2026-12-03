import { redirect } from "next/navigation";

import { resolveRole, type AppRole } from "@/features/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string | null;
  role: AppRole | null;
  landlordIds: string[];
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("is_super_admin").eq("id", user.id).maybeSingle(),
    supabase.from("landlord_members").select("landlord_id, role").eq("user_id", user.id),
  ]);

  return {
    id: user.id,
    email: user.email ?? null,
    role: resolveRole(profile?.is_super_admin ?? false, memberships ?? []),
    landlordIds: (memberships ?? []).map((membership) => membership.landlord_id),
  };
}

export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireSessionUser();
  if (user.role !== "super_admin") redirect("/dashboard");
  return user;
}
