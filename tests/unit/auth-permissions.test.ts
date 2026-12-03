import { describe, expect, it } from "vitest";

import {
  canManageLandlords,
  canManageTenantData,
  canRecordPayments,
  resolveRole,
} from "@/features/auth/permissions";

describe("role permissions", () => {
  it("allows only super admins to manage landlords", () => {
    expect(canManageLandlords("super_admin")).toBe(true);
    expect(canManageLandlords("landlord")).toBe(false);
    expect(canManageLandlords("caretaker")).toBe(false);
    expect(canManageLandlords(null)).toBe(false);
  });

  it("allows landlords and super admins to manage tenant data", () => {
    expect(canManageTenantData("landlord")).toBe(true);
    expect(canManageTenantData("super_admin")).toBe(true);
    expect(canManageTenantData("caretaker")).toBe(false);
  });

  it("allows every signed-in role to record payments", () => {
    expect(canRecordPayments("caretaker")).toBe(true);
    expect(canRecordPayments("landlord")).toBe(true);
    expect(canRecordPayments(null)).toBe(false);
  });

  it("resolves the most capable role from memberships", () => {
    expect(resolveRole(true, [{ role: "caretaker" }])).toBe("super_admin");
    expect(resolveRole(false, [{ role: "caretaker" }, { role: "landlord" }])).toBe("landlord");
    expect(resolveRole(false, [{ role: "caretaker" }])).toBe("caretaker");
    expect(resolveRole(false, [])).toBeNull();
  });
});
