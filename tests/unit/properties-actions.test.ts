import { describe, expect, it, vi } from "vitest";

import type { ActionState } from "@/features/auth/action-state";
import {
  createBuilding,
  updateBuilding,
  deleteBuilding,
  createUnit,
  updateUnit,
  deleteUnit,
  createTenant,
  updateTenant,
  deleteTenant,
  createTenancy,
  updateTenancy,
  deleteTenancy,
  endTenancy,
} from "@/features/properties/actions";

const mockInsert = {
  select: vi.fn().mockReturnThis(),
  single: vi.fn().mockResolvedValue({ data: { id: "new-id" }, error: null }),
  error: null,
};

const mockUpdate = {
  eq: vi.fn().mockResolvedValue({ data: [{}], error: null }),
};

const mockDelete = {
  eq: vi.fn().mockResolvedValue({ data: null, error: null }),
};

const mockSelect = {
  eq: vi.fn().mockReturnThis(),
  single: vi.fn().mockResolvedValue({
    data: { landlord_id: "30000000-0000-4000-8000-000000000001" },
    error: null,
  }),
  then: vi.fn((resolve) =>
    resolve({ data: [{ landlord_id: "30000000-0000-4000-8000-000000000001" }], error: null }),
  ),
};

const mockClient = {
  from: vi.fn(() => ({
    insert: vi.fn(() => mockInsert),
    update: vi.fn(() => mockUpdate),
    delete: vi.fn(() => mockDelete),
    select: vi.fn(() => mockSelect),
  })),
};

vi.mock("@/lib/supabase/server", function () {
  return {
    createClient: vi.fn(function () {
      return mockClient;
    }),
  };
});

vi.mock("next/cache", function () {
  return { revalidatePath: vi.fn() };
});

vi.mock("@/lib/auth", function () {
  return { requireSessionUser: vi.fn() };
});

describe("properties actions - createBuilding", function () {
  it("rejects when user has no landlord role (caretaker)", async function () {
    const mod = await import("@/lib/auth");
    vi.mocked(mod.requireSessionUser).mockResolvedValue({
      id: "user-1",
      email: "caretaker@example.com",
      role: "caretaker",
      landlordIds: [],
    });

    const formData = new FormData();
    formData.append("name", "Test Building");
    formData.append("water_mode", "shared_meter");

    const result = await createBuilding({} as ActionState, formData);
    expect(result.error).toBeDefined();
    expect(result.error).toContain("landlord");
  });

  it("succeeds for landlord", async function () {
    const mod = await import("@/lib/auth");
    vi.mocked(mod.requireSessionUser).mockResolvedValue({
      id: "user-1",
      email: "landlord@example.com",
      role: "landlord",
      landlordIds: ["30000000-0000-4000-8000-000000000001"],
    });

    const formData = new FormData();
    formData.append("name", "Test Building");
    formData.append("water_mode", "shared_meter");

    const result = await createBuilding({} as ActionState, formData);
    expect(result.success).toBe(true);
  });

  it("succeeds for super_admin with landlord_id in form", async function () {
    const mod = await import("@/lib/auth");
    vi.mocked(mod.requireSessionUser).mockResolvedValue({
      id: "user-1",
      email: "superadmin@example.com",
      role: "super_admin",
      landlordIds: [],
    });

    const formData = new FormData();
    formData.append("name", "Test Building");
    formData.append("water_mode", "shared_meter");
    formData.append("landlord_id", "30000000-0000-4000-8000-000000000001");

    const result = await createBuilding({} as ActionState, formData);
    expect(result.success).toBe(true);
  });
});

describe("properties actions - deleteBuilding", function () {
  it("works for super_admin", async function () {
    const mod = await import("@/lib/auth");
    vi.mocked(mod.requireSessionUser).mockResolvedValue({
      id: "user-1",
      email: "superadmin@example.com",
      role: "super_admin",
      landlordIds: [],
    });

    const result = await deleteBuilding("building-id");
    expect(result.success).toBe(true);
  });
});
