import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActionState } from "@/features/auth/action-state";
import { generateCharges, recordPayment, voidPayment } from "@/features/payments/actions";

vi.mock("@/lib/auth", () => ({ requireSessionUser: vi.fn() }));

const mockInsert = vi.fn();
const mockRpc = vi.fn();
const mockSingle = vi.fn();

const mockClient = {
  from: vi.fn((table: string) => {
    if (table === "tenancies") {
      return {
        select: () => ({ eq: () => ({ single: mockSingle }) }),
      };
    }
    if (table === "payments") {
      return { insert: mockInsert };
    }
    return {};
  }),
  rpc: mockRpc,
};

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(() => mockClient) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { requireSessionUser } = await import("@/lib/auth");

function setUser(role: "landlord" | "caretaker" | "super_admin") {
  (requireSessionUser as any).mockResolvedValue({
    id: "user-1",
    email: `${role}@example.com`,
    role,
    landlordIds: ["30000000-0000-4000-8000-000000000001"],
  });
}

function paymentForm(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  formData.set("tenancy_id", "30000000-0000-4000-8000-000000000051");
  formData.set("amount", "5000");
  formData.set("method", "mpesa");
  formData.set("reference", "ABC123");
  formData.set("paid_on", "2026-12-05");
  for (const [key, value] of Object.entries(overrides)) formData.set(key, value);
  return formData;
}

describe("payment actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSingle.mockResolvedValue({
      data: { landlord_id: "30000000-0000-4000-8000-000000000001" },
      error: null,
    });
    mockInsert.mockReturnValue({ error: null });
    mockRpc.mockResolvedValue({ error: null });
  });

  it("records a payment with the signed-in user as recorded_by", async () => {
    setUser("caretaker");
    const result = await recordPayment({} as ActionState, paymentForm());
    expect(result.success).toBe(true);
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ recorded_by: "user-1", amount: 5000, method: "mpesa" }),
    );
  });

  it("maps duplicate M-Pesa references to a friendly error", async () => {
    setUser("caretaker");
    mockInsert.mockReturnValue({ error: { message: "duplicate key idx_payments_reference" } });
    const result = await recordPayment({} as ActionState, paymentForm());
    expect(result.error).toContain("already been recorded");
  });

  it("lets a caretaker record a payment", async () => {
    setUser("caretaker");
    const result = await recordPayment({} as ActionState, paymentForm());
    expect(result.success).toBe(true);
  });

  it("denies voiding to a caretaker", async () => {
    setUser("caretaker");
    const result = await voidPayment("30000000-0000-4000-8000-000000000072", "duplicate");
    expect(result.error).toContain("landlord");
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("voids a payment for a landlord via RPC", async () => {
    setUser("landlord");
    const result = await voidPayment("30000000-0000-4000-8000-000000000072", "duplicate");
    expect(result.success).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith("void_payment", {
      p_payment_id: "30000000-0000-4000-8000-000000000072",
      p_reason: "duplicate",
    });
  });

  it("denies charge generation to a caretaker", async () => {
    setUser("caretaker");
    const formData = new FormData();
    formData.set("period", "2026-12-01");
    const result = await generateCharges({} as ActionState, formData);
    expect(result.error).toContain("landlord");
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("generates charges scoped to the landlord", async () => {
    setUser("landlord");
    const formData = new FormData();
    formData.set("period", "2026-12-01");
    const result = await generateCharges({} as ActionState, formData);
    expect(result.success).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith("generate_monthly_charges", {
      p_period: "2026-12-01",
      p_landlord_id: "30000000-0000-4000-8000-000000000001",
    });
  });
});
