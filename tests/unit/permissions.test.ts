import { describe, expect, it } from "vitest";

import {
  canAccessAdmin,
  canManageLandlords,
  canManageTenantData,
  canRecordPayments,
  canViewOwnData,
  resolveRole,
} from "@/features/auth/permissions";

describe("resolveRole", () => {
  it("returns super_admin for super admin users", () => {
    expect(resolveRole(true, [])).toBe("super_admin");
  });

  it("returns landlord for landlord members", () => {
    expect(resolveRole(false, [{ role: "landlord" }])).toBe("landlord");
  });

  it("returns caretaker for caretaker members", () => {
    expect(resolveRole(false, [{ role: "caretaker" }])).toBe("caretaker");
  });

  it("returns tenant for tenant members", () => {
    expect(resolveRole(false, [{ role: "tenant" }])).toBe("tenant");
  });

  it("returns null for users with no role", () => {
    expect(resolveRole(false, [])).toBeNull();
  });

  it("prioritizes super_admin over other roles", () => {
    expect(resolveRole(true, [{ role: "landlord" }])).toBe("super_admin");
  });

  it("prioritizes landlord over caretaker", () => {
    expect(resolveRole(false, [{ role: "caretaker" }, { role: "landlord" }])).toBe("landlord");
  });
});

describe("canManageLandlords", () => {
  it("allows super_admin", () => {
    expect(canManageLandlords("super_admin")).toBe(true);
  });

  it("denies landlord", () => {
    expect(canManageLandlords("landlord")).toBe(false);
  });

  it("denies caretaker", () => {
    expect(canManageLandlords("caretaker")).toBe(false);
  });

  it("denies tenant", () => {
    expect(canManageLandlords("tenant")).toBe(false);
  });

  it("denies null", () => {
    expect(canManageLandlords(null)).toBe(false);
  });
});

describe("canManageTenantData", () => {
  it("allows super_admin", () => {
    expect(canManageTenantData("super_admin")).toBe(true);
  });

  it("allows landlord", () => {
    expect(canManageTenantData("landlord")).toBe(true);
  });

  it("denies caretaker", () => {
    expect(canManageTenantData("caretaker")).toBe(false);
  });

  it("denies tenant", () => {
    expect(canManageTenantData("tenant")).toBe(false);
  });
});

describe("canRecordPayments", () => {
  it("allows super_admin", () => {
    expect(canRecordPayments("super_admin")).toBe(true);
  });

  it("allows landlord", () => {
    expect(canRecordPayments("landlord")).toBe(true);
  });

  it("allows caretaker", () => {
    expect(canRecordPayments("caretaker")).toBe(true);
  });

  it("denies tenant", () => {
    expect(canRecordPayments("tenant")).toBe(false);
  });

  it("denies null", () => {
    expect(canRecordPayments(null)).toBe(false);
  });
});

describe("canViewOwnData", () => {
  it("allows tenant", () => {
    expect(canViewOwnData("tenant")).toBe(true);
  });

  it("denies landlord", () => {
    expect(canViewOwnData("landlord")).toBe(false);
  });

  it("denies caretaker", () => {
    expect(canViewOwnData("caretaker")).toBe(false);
  });

  it("denies super_admin", () => {
    expect(canViewOwnData("super_admin")).toBe(false);
  });
});

describe("canAccessAdmin", () => {
  it("allows super_admin", () => {
    expect(canAccessAdmin("super_admin")).toBe(true);
  });

  it("denies landlord", () => {
    expect(canAccessAdmin("landlord")).toBe(false);
  });

  it("denies caretaker", () => {
    expect(canAccessAdmin("caretaker")).toBe(false);
  });

  it("denies tenant", () => {
    expect(canAccessAdmin("tenant")).toBe(false);
  });
});
