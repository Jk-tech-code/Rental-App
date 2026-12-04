import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActionState } from "@/features/auth/action-state";
import type { SessionUser } from "@/lib/auth";
import { createCharge, postWaterBill } from "@/features/charges/actions";

vi.mock("@/lib/auth", () => ({ requireSessionUser: vi.fn() }));

const LANDLORD = "30000000-0000-4000-8000-000000000001";
const TENANCY = "30000000-0000-4000-8000-000000000051";
const BUILDING = "30000000-0000-4000-8000-000000000021";

type Row = Record<string, any>;

const rows: Record<string, Row[]> = {
  tenancies: [
    { id: TENANCY, landlord_id: LANDLORD, unit_id: "u1", status: "active" },
    { id: "t2", landlord_id: LANDLORD, unit_id: "u2", status: "active" },
  ],
  water_bills: [
    {
      id: "30000000-0000-4000-8000-000000000081",
      landlord_id: LANDLORD,
      building_id: BUILDING,
      period: "2026-12-01",
      total_amount: 500,
      split_method: "flat_per_unit",
    },
  ],
  units: [
    { id: "u1", building_id: BUILDING, status: "occupied" },
    { id: "u2", building_id: BUILDING, status: "occupied" },
  ],
  charges: [],
};

const inserted: Row[] = [];

function builder(table: string) {
  let current = [...(rows[table] ?? [])];
  const chain: any = {
    select: () => chain,
    eq: (key: string, value: any) => {
      current = current.filter((row) => row[key] === value);
      return chain;
    },
    single: async () => ({ data: current[0] ?? null, error: null }),
    insert: (value: Row | Row[]) => {
      const values = Array.isArray(value) ? value : [value];
      inserted.push(...values);
      return { error: null };
    },
    then: (resolve: any, reject: any) =>
      Promise.resolve({ data: current, error: null }).then(resolve, reject),
  };
  return chain;
}

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(() => ({ from: builder })) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { requireSessionUser } = await import("@/lib/auth");

function setUser(role: "landlord" | "caretaker" | "super_admin") {
  (requireSessionUser as ReturnType<typeof vi.fn>).mockResolvedValue({
    id: "user-1",
    email: `${role}@example.com`,
    role,
    landlordIds: [LANDLORD],
  } as SessionUser);
}

function chargeForm(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  formData.set("tenancyId", TENANCY);
  formData.set("period", "2026-12-01");
  formData.set("type", "service");
  formData.set("amount", "500");
  formData.set("description", "Service charge");
  for (const [key, value] of Object.entries(overrides)) formData.set(key, value);
  return formData;
}

describe("fee actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    inserted.length = 0;
  });

  it("denies createCharge to a caretaker", async () => {
    setUser("caretaker");
    const result = await createCharge({} as ActionState, chargeForm());
    expect(result.error).toContain("landlord");
    expect(inserted).toHaveLength(0);
  });

  it("creates a service charge for a landlord", async () => {
    setUser("landlord");
    const result = await createCharge({} as ActionState, chargeForm());
    expect(result.success).toBe(true);
    expect(inserted).toEqual([
      expect.objectContaining({ type: "service", amount: 500, tenancy_id: TENANCY }),
    ]);
  });

  it("rejects a mid-month charge period", async () => {
    setUser("landlord");
    const result = await createCharge({} as ActionState, chargeForm({ period: "2026-12-05" }));
    expect(result.fieldErrors?.period).toBeDefined();
    expect(inserted).toHaveLength(0);
  });

  it("posts a flat water charge to occupied units", async () => {
    setUser("landlord");
    const formData = new FormData();
    formData.set("waterBillId", "30000000-0000-4000-8000-000000000081");
    const result = await postWaterBill({} as ActionState, formData);
    expect(result.success).toBe(true);
    expect(inserted).toHaveLength(2);
    expect(inserted[0]).toEqual(
      expect.objectContaining({ type: "water", amount: 500, description: "Water (flat_per_unit)" }),
    );
  });
});
