import { describe, expect, it, vi } from "vitest";

import type { ActionState } from "@/features/auth/action-state";
import type { SessionUser } from "@/lib/auth";
import {
  generateMonthlyCharges,
  applyLateFees,
  createCharge,
  updateCharge,
  deleteCharge,
  recordPayment,
  voidPayment,
} from "@/features/charges/actions";

vi.mock("@/lib/auth", () => ({
  requireSessionUser: vi.fn(),
}));

const mockFrom = {
  insert: vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { id: "new-id" }, error: null }),
    error: null,
  })),
  update: vi.fn(() => ({
    eq: vi.fn().mockResolvedValue({ data: [{}], error: null }),
  })),
  "delete": vi.fn(() => ({
    eq: vi.fn().mockResolvedValue({ data: null, error: null }),
  })),
  select: vi.fn(() => ({
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { landlord_id: "30000000-0000-4000-8000-000000000001" }, error: null }),
    then: vi.fn((resolve) => resolve({ data: [{ landlord_id: "30000000-0000-4000-8000-000000000001" }], error: null })),
  })),
};

const mockSupabaseClient = {
  from: vi.fn(() => mockFrom),
  rpc: vi.fn().mockResolvedValue({ data: 5, error: null }),
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => mockSupabaseClient),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireSessionUser: vi.fn(),
}));

describe("charges actions", () => {
  it("generateMonthlyCharges requires landlord role", async () => {
    const { requireSessionUser } = await import("@/lib/auth");
    (requireSessionUser as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "user-1",
      email: "caretaker@example.com",
      role: "caretaker",
      landlordIds: ["30000000-0000-4000-8000-000000000001"],
    } as SessionUser);

    const formData = new FormData();
    formData.append("period", "2026-01-01");

    const result = await generateMonthlyCharges({} as ActionState, formData);
    expect(result.error).toContain("landlord");
  });

  it("generateMonthlyCharges succeeds for landlord", async () => {
    const { requireSessionUser } = await import("@/lib/auth");
    (requireSessionUser as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "user-1",
      email: "landlord@example.com",
      role: "landlord",
      landlordIds: ["30000000-0000-4000-8000-000000000001"],
    } as SessionUser);

    const formData = new FormData();
    formData.append("period", "2026-01-01");

    const result = await generateMonthlyCharges({} as ActionState, formData);
    expect(result.success).toBe(true);
  });

  it("applyLateFees requires landlord role", async () => {
    const { requireSessionUser } = await import("@/lib/auth");
    (requireSessionUser as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "user-1",
      email: "caretaker@example.com",
      role: "caretaker",
      landlordIds: ["30000000-0000-4000-8000-000000000001"],
    } as SessionUser);

    const formData = new FormData();
    formData.append("asOf", "2026-01-10");

    const result = await applyLateFees({} as ActionState, formData);
    expect(result.error).toContain("landlord");
  });
});
