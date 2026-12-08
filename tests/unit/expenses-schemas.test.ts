import { describe, expect, it } from "vitest";

import {
  expenseSchema,
  maintenanceRequestSchema,
  rentIncreaseSchema,
} from "@/features/expenses/schemas";

describe("Expense Schema", () => {
  it("accepts valid expense data", () => {
    const result = expenseSchema.safeParse({
      building_id: "30000000-0000-4000-8000-000000000021",
      category: "maintenance",
      description: "Plumbing repair",
      amount: 5000,
      incurred_on: "2026-12-08",
    });
    expect(result.success).toBe(true);
  });

  it("accepts expense without building", () => {
    const result = expenseSchema.safeParse({
      building_id: null,
      category: "utility",
      description: "Electricity bill",
      amount: 3000,
      incurred_on: "2026-12-08",
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative amount", () => {
    const result = expenseSchema.safeParse({
      building_id: null,
      category: "maintenance",
      description: "Test",
      amount: -100,
      incurred_on: "2026-12-08",
    });
    expect(result.success).toBe(false);
  });

  it("rejects zero amount", () => {
    const result = expenseSchema.safeParse({
      building_id: null,
      category: "maintenance",
      description: "Test",
      amount: 0,
      incurred_on: "2026-12-08",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid category", () => {
    const result = expenseSchema.safeParse({
      building_id: null,
      category: "invalid",
      description: "Test",
      amount: 1000,
      incurred_on: "2026-12-08",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty description", () => {
    const result = expenseSchema.safeParse({
      building_id: null,
      category: "maintenance",
      description: "",
      amount: 1000,
      incurred_on: "2026-12-08",
    });
    expect(result.success).toBe(false);
  });
});

describe("Maintenance Request Schema", () => {
  it("accepts valid maintenance request", () => {
    const result = maintenanceRequestSchema.safeParse({
      unit_id: "30000000-0000-4000-8000-000000000031",
      tenancy_id: null,
      title: "Leaking faucet",
      description: "Kitchen sink is leaking",
      priority: "medium",
      estimated_cost: 2000,
    });
    expect(result.success).toBe(true);
  });

  it("accepts request without unit", () => {
    const result = maintenanceRequestSchema.safeParse({
      unit_id: undefined,
      tenancy_id: undefined,
      title: "General maintenance",
      description: undefined,
      priority: "low",
      estimated_cost: undefined,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty title", () => {
    const result = maintenanceRequestSchema.safeParse({
      unit_id: null,
      tenancy_id: null,
      title: "",
      description: null,
      priority: "medium",
      estimated_cost: null,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid priority", () => {
    const result = maintenanceRequestSchema.safeParse({
      unit_id: null,
      tenancy_id: null,
      title: "Test",
      description: null,
      priority: "invalid",
      estimated_cost: null,
    });
    expect(result.success).toBe(false);
  });

  it("accepts all valid priorities", () => {
    const priorities = ["low", "medium", "high", "urgent"];
    priorities.forEach((priority) => {
      const result = maintenanceRequestSchema.safeParse({
        unit_id: undefined,
        tenancy_id: undefined,
        title: "Test",
        description: undefined,
        priority,
        estimated_cost: undefined,
      });
      expect(result.success).toBe(true);
    });
  });
});

describe("Rent Increase Schema", () => {
  it("accepts valid rent increase", () => {
    const result = rentIncreaseSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      new_amount: 12000,
      effective_date: "2027-01-01",
      notice_date: "2026-12-01",
      reason: "Market adjustment",
    });
    expect(result.success).toBe(true);
  });

  it("accepts rent increase without reason", () => {
    const result = rentIncreaseSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      new_amount: 12000,
      effective_date: "2027-01-01",
      notice_date: "2026-12-01",
      reason: undefined,
    });
    expect(result.success).toBe(true);
  });

  it("rejects non-positive amount", () => {
    const result = rentIncreaseSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      new_amount: 0,
      effective_date: "2027-01-01",
      notice_date: "2026-12-01",
      reason: null,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date format", () => {
    const result = rentIncreaseSchema.safeParse({
      tenancy_id: "30000000-0000-4000-8000-000000000051",
      new_amount: 12000,
      effective_date: "invalid-date",
      notice_date: "2026-12-01",
      reason: null,
    });
    expect(result.success).toBe(false);
  });
});
