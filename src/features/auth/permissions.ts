export type AppRole = "super_admin" | "landlord" | "caretaker";
export function resolveRole(
  isSuperAdmin: boolean,
  memberships: ReadonlyArray<{ role: string }>,
): AppRole | null {
  if (isSuperAdmin) return "super_admin";
  if (memberships.some((membership) => membership.role === "landlord")) return "landlord";
  if (memberships.some((membership) => membership.role === "caretaker")) return "caretaker";
  return null;
}

export function canManageLandlords(role: AppRole | null): boolean {
  return role === "super_admin";
}

export function canManageTenantData(role: AppRole | null): boolean {
  return role === "super_admin" || role === "landlord";
}

export function canRecordPayments(role: AppRole | null): boolean {
  return role !== null;
}
