import { beforeEach, describe, expect, it, vi } from "vitest";

import { uploadDocument } from "@/features/statements/documents";

const mockFrom = vi.fn();
const mockClient = {
  from: mockFrom,
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn().mockResolvedValue({ data: { path: "tenant-1/lease.pdf" }, error: null }),
      createSignedUrl: vi
        .fn()
        .mockResolvedValue({ data: { signedUrl: "https://signed.url/lease.pdf" }, error: null }),
    })),
  },
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => mockClient),
}));

vi.mock("@/lib/auth", () => ({ requireSessionUser: vi.fn() }));

const { requireSessionUser } = await import("@/lib/auth");

const LANDLORD = "30000000-0000-4000-8000-000000000001";

function setUser(role: "landlord" | "caretaker" | "super_admin") {
  (requireSessionUser as any).mockResolvedValue({
    id: "user-1",
    email: `${role}@example.com`,
    role,
    landlordIds: [LANDLORD],
  });
}

describe("uploadDocument", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: vi.fn().mockResolvedValue({
            data: { landlord_id: "30000000-0000-4000-8000-000000000001" },
            error: null,
          }),
        }),
      }),
      insert: vi.fn().mockResolvedValue({ error: null }),
    });
  });

  it("uploads a document and returns a signed URL", async () => {
    setUser("landlord");
    const file = new File(["test"], "lease.pdf", { type: "application/pdf" });
    const result = await uploadDocument({ tenancyId: "t1", file, type: "lease" });
    expect(result.success).toBe(true);
    expect(result.signedUrl).toContain("signed.url/lease.pdf");
  });

  it("rejects non-landlord users", async () => {
    setUser("caretaker");
    const file = new File(["test"], "lease.pdf", { type: "application/pdf" });
    const result = await uploadDocument({ tenancyId: "t1", file, type: "lease" });
    expect(result.error).toContain("landlord");
  });
});
