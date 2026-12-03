import { describe, expect, it } from "vitest";

import {
  createBuildingSchema,
  updateBuildingSchema,
  createUnitSchema,
  updateUnitSchema,
  createTenantSchema,
  updateTenantSchema,
  createTenancySchema,
  updateTenancySchema,
} from "@/features/properties/schemas";

describe("createBuildingSchema", () => {
  it("accepts required fields with valid water_mode", () => {
    const result = createBuildingSchema.safeParse({
      name: "Pilot Building",
      location: "Kitengela",
      water_mode: "shared_meter",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid water_mode", () => {
    const result = createBuildingSchema.safeParse({
      name: "Pilot Building",
      water_mode: "invalid",
    });
    expect(result.success).toBe(false);
  });
});

describe("createUnitSchema", () => {
  it("accepts required fields with valid status", () => {
    const result = createUnitSchema.safeParse({
      buildingId: "30000000-0000-4000-8000-000000000021",
      label: "U1",
      unit_type: "bedsitter",
      default_rent: 10000,
      status: "vacant",
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative rent", () => {
    const result = createUnitSchema.safeParse({
      buildingId: "30000000-0000-4000-8000-000000000021",
      label: "U1",
      default_rent: -5000,
      status: "vacant",
    });
    expect(result.success).toBe(false);
  });
});

describe("createTenantSchema", () => {
  it("accepts required name and optional phones", () => {
    const result = createTenantSchema.safeParse({
      full_name: "Amina Otieno",
      phone: "0712345678",
      alt_phone: "0722345678",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing name", () => {
    const result = createTenantSchema.safeParse({
      phone: "0712345678",
    });
    expect(result.success).toBe(false);
  });
});

describe("createTenancySchema", () => {
  it("accepts required fields with valid due_day and late_fee_rule", () => {
    const result = createTenancySchema.safeParse({
      unitId: "30000000-0000-4000-8000-000000000031",
      tenantId: "30000000-0000-4000-8000-000000000041",
      start_date: "2026-01-01",
      rent_amount: 10000,
      due_day: 5,
      late_fee_rule: { grace_days: 5, amount: 500 },
      status: "active",
    });
    expect(result.success).toBe(true);
  });

  it("rejects due_day outside 1-31", () => {
    const result = createTenancySchema.safeParse({
      unitId: "30000000-0000-4000-8000-000000000031",
      tenantId: "30000000-0000-4000-8000-000000000041",
      start_date: "2026-01-01",
      rent_amount: 10000,
      due_day: 32,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid late_fee_rule structure", () => {
    const result = createTenancySchema.safeParse({
      unitId: "30000000-0000-4000-8000-000000000031",
      tenantId: "30000000-0000-4000-8000-000000000041",
      start_date: "2026-01-01",
      rent_amount: 10000,
      due_day: 5,
      late_fee_rule: { grace_days: -1, amount: 500 },
    });
    expect(result.success).toBe(false);
  });
});
