import { describe, expect, it } from "vitest";

import { formatKES } from "@/lib/money";

describe("formatKES", () => {
  it("formats whole KES amounts with thousands separators", () => {
    expect(formatKES(12000)).toBe("KES 12,000");
  });

  it("formats zero", () => {
    expect(formatKES(0)).toBe("KES 0");
  });

  it("rejects fractional KES amounts", () => {
    expect(() => formatKES(12.5)).toThrow(/integer/);
  });
});
