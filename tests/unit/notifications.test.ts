import { describe, expect, it } from "vitest";

import {
  normalizePhone,
  reminderKind,
  renderSmsTemplate,
} from "@/features/notifications/reminders";

describe("normalizePhone", () => {
  it("converts local Kenyan numbers to E.164", () => {
    expect(normalizePhone("0712345678")).toBe("+254712345678");
  });

  it("accepts already-normalised numbers", () => {
    expect(normalizePhone("+254712345678")).toBe("+254712345678");
  });

  it("rejects invalid numbers", () => {
    expect(() => normalizePhone("123")).toThrow(/phone/i);
  });
});

describe("reminderKind", () => {
  it("returns none before the reminder window", () => {
    expect(reminderKind("2026-12-10", "2026-12-01", 3, 5)).toBeNull();
  });

  it("returns before inside the pre-due window", () => {
    expect(reminderKind("2026-12-10", "2026-12-08", 3, 5)).toBe("before");
  });

  it("returns due on the due date", () => {
    expect(reminderKind("2026-12-10", "2026-12-10", 3, 5)).toBe("due");
  });

  it("returns after inside the grace window", () => {
    expect(reminderKind("2026-12-10", "2026-12-13", 3, 5)).toBe("after");
  });

  it("returns none past the grace window", () => {
    expect(reminderKind("2026-12-10", "2026-12-20", 3, 5)).toBeNull();
  });
});

describe("renderSmsTemplate", () => {
  it("replaces placeholders with values", () => {
    const message = renderSmsTemplate("Hi {tenant}, unit {unit} owes {amount}", {
      tenant: "Amina",
      unit: "U1",
      amount: "KES 5,000",
    });
    expect(message).toBe("Hi Amina, unit U1 owes KES 5,000");
  });

  it("truncates to 160 characters", () => {
    const message = renderSmsTemplate("{text}", { text: "x".repeat(300) });
    expect(message.length).toBe(160);
  });
});
