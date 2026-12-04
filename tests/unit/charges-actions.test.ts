import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActionState } from "@/features/auth/action-state";
import type { SessionUser } from "@/lib/auth";
import { applyLateFees, generateCharges } from "@/features/charges/actions";

vi.mock("@/lib/auth", () => ({ requireSessionUser: vi.fn() }));

const mockRpc = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => ({ rpc: mockRpc })),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { requireSessionUser } = await import("@/lib/auth");

function setUser(role: "landlord" | "caretaker" | "super_admin") {
  (requireSessionUser as ReturnType<typeof vi.fn>).mockResolvedValue({
    id: "user-1",
    email: `${role}@example.com`,
    role,
    landlordIds: ["30000000-0000-4000-8000-000000000001"],
  } as SessionUser);
}

function form(period: string) {
  const formData = new FormData();
  formData.append("period", period);
  return formData;
}

describe("charges actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRpc.mockResolvedValue({ error: null });
  });

  it("generateCharges requires a landlord role", async () => {
    setUser("caretaker");
    const result = await generateCharges({} as ActionState, form("2026-01-01"));
    expect(result.error).toContain("landlord");
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("generateCharges rejects a mid-month period", async () => {
    setUser("landlord");
    const result = await generateCharges({} as ActionState, form("2026-01-05"));
    expect(result.fieldErrors?.period).toBeDefined();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("generateCharges succeeds for a landlord, scoped to their landlord", async () => {
    setUser("landlord");
    const result = await generateCharges({} as ActionState, form("2026-01-01"));
    expect(result.success).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith("generate_monthly_charges", {
      p_period: "2026-01-01",
      p_landlord_id: "30000000-0000-4000-8000-000000000001",
    });
  });

  it("generateCharges lets a super admin target another landlord", async () => {
    setUser("super_admin");
    const formData = form("2026-01-01");
    formData.append("landlordId", "80000000-0000-4000-8000-000000000001");
    const result = await generateCharges({} as ActionState, formData);
    expect(result.success).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith("generate_monthly_charges", {
      p_period: "2026-01-01",
      p_landlord_id: "80000000-0000-4000-8000-000000000001",
    });
  });

  it("applyLateFees requires a landlord role", async () => {
    setUser("caretaker");
    const formData = new FormData();
    formData.append("asOf", "2026-01-10");
    const result = await applyLateFees({} as ActionState, formData);
    expect(result.error).toContain("landlord");
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("applyLateFees succeeds for a landlord", async () => {
    setUser("landlord");
    const formData = new FormData();
    formData.append("asOf", "2026-01-10");
    const result = await applyLateFees({} as ActionState, formData);
    expect(result.success).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith("apply_late_fees", {
      p_as_of: "2026-01-10",
      p_landlord_id: "30000000-0000-4000-8000-000000000001",
    });
  });
});
