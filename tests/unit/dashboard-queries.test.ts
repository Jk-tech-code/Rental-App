import { beforeEach, describe, expect, it, vi } from "vitest";

const LANDLORD = "30000000-0000-4000-8000-000000000001";

type Row = Record<string, any>;

const rows: Record<string, Row[]> = {
  building_month_summary: [
    {
      landlord_id: LANDLORD,
      period: "2026-12-01",
      expected: 100000,
      collected: 65000,
      arrears: 35000,
    },
  ],
  rent_month_summary: [
    {
      landlord_id: LANDLORD,
      period: "2026-12-01",
      expected: 100000,
      collected: 65000,
      arrears: 35000,
    },
  ],
  units: [
    { id: "1", label: "U1", status: "occupied", default_rent: 10000, landlord_id: LANDLORD },
    { id: "2", label: "U2", status: "occupied", default_rent: 10000, landlord_id: LANDLORD },
    { id: "3", label: "U3", status: "occupied", default_rent: 12000, landlord_id: LANDLORD },
    { id: "4", label: "U4", status: "vacant", default_rent: 10000, landlord_id: LANDLORD },
  ],
  tenancies: [
    {
      id: "t1",
      unit_id: "1",
      landlord_id: LANDLORD,
      status: "active",
      rent_amount: 10000,
      due_day: 5,
      tenant: { full_name: "Amina" },
      unit: { label: "U1" },
    },
    {
      id: "t2",
      unit_id: "2",
      landlord_id: LANDLORD,
      status: "active",
      rent_amount: 10000,
      due_day: 5,
      tenant: { full_name: "Brian" },
      unit: { label: "U2" },
    },
    {
      id: "t3",
      unit_id: "3",
      landlord_id: LANDLORD,
      status: "active",
      rent_amount: 12000,
      due_day: 5,
      tenant: { full_name: "Caroline" },
      unit: { label: "U3" },
    },
  ],
  charges: [
    { tenancy_id: "t1", landlord_id: LANDLORD, period: "2026-12-01", type: "rent", amount: 10000 },
    { tenancy_id: "t2", landlord_id: LANDLORD, period: "2026-12-01", type: "rent", amount: 10000 },
    { tenancy_id: "t3", landlord_id: LANDLORD, period: "2026-12-01", type: "rent", amount: 12000 },
  ],
  payments: [
    {
      tenancy_id: "t1",
      landlord_id: LANDLORD,
      paid_on: "2026-12-04",
      amount: 10000,
      voided_at: null,
    },
    {
      tenancy_id: "t2",
      landlord_id: LANDLORD,
      paid_on: "2026-12-04",
      amount: 5000,
      voided_at: null,
    },
  ],
  tenancy_balances: [
    { tenancy_id: "t1", landlord_id: LANDLORD, balance: 0, total_paid: 10000 },
    { tenancy_id: "t2", landlord_id: LANDLORD, balance: 5000, total_paid: 5000 },
    { tenancy_id: "t3", landlord_id: LANDLORD, balance: 12000, total_paid: 0 },
  ],
};

function builder(table: string) {
  let current = [...(rows[table] ?? [])];
  const chain: any = {
    select: () => chain,
    eq: (key: string, value: any) => {
      current = current.filter((row) => row[key] === value);
      return chain;
    },
    gte: (key: string, value: any) => {
      current = current.filter((row) => row[key] >= value);
      return chain;
    },
    lt: (key: string, value: any) => {
      current = current.filter((row) => row[key] < value);
      return chain;
    },
    gt: (key: string, value: any) => {
      current = current.filter((row) => row[key] > value);
      return chain;
    },
    in: (key: string, values: unknown[]) => {
      current = current.filter((row) => values.includes(row[key]));
      return chain;
    },
    order: () => chain,
    limit: () => chain,
    single: async () => ({ data: current[0] ?? null, error: null }),
    then: (resolve: any, reject: any) =>
      Promise.resolve({ data: current, error: null }).then(resolve, reject),
  };
  return chain;
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({ from: (table: string) => builder(table) }),
}));

vi.mock("@/lib/auth", () => ({ requireSessionUser: vi.fn() }));

const { getDashboardSummary, getUnitsList, getOwingMost } =
  await import("@/features/dashboard/queries");
const { requireSessionUser } = await import("@/lib/auth");

describe("dashboard queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (requireSessionUser as any).mockResolvedValue({
      id: "user-1",
      email: "landlord@example.com",
      role: "landlord",
      landlordIds: [LANDLORD],
    });
  });

  it("getDashboardSummary returns expected/collected/arrears", async () => {
    await expect(getDashboardSummary("2026-12-01")).resolves.toEqual({
      expected: 100000,
      collected: 65000,
      arrears: 35000,
    });
  });

  it("getUnitsList classifies paid, partial, unpaid and vacant", async () => {
    const units = await getUnitsList("2026-12-01");
    expect(units).toHaveLength(4);
    expect(units.map((unit) => [unit.label, unit.status])).toEqual([
      ["U1", "paid"],
      ["U2", "partial"],
      ["U3", "unpaid"],
      ["U4", "vacant"],
    ]);
  });

  it("getOwingMost reuses arrears and computes days late", async () => {
    const owing = await getOwingMost("2026-12-01", "2026-12-20");
    expect(owing).toHaveLength(2);
    expect(owing[0]).toMatchObject({
      tenant_name: "Caroline",
      unit_label: "U3",
      balance: 12000,
      days_late: 15,
    });
    expect(owing[1]).toMatchObject({ tenant_name: "Brian", balance: 5000 });
  });
});
