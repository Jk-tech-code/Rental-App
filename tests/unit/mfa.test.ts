import { describe, expect, it } from "vitest";

import {
  generateBackupCodes,
  generateTotpCode,
  generateTotpSecret,
  verifyBackupCode,
  verifyTotpCode,
} from "@/features/auth/mfa";

describe("MFA TOTP", () => {
  it("generates a valid base32 secret", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(secret.length).toBe(20); // 160 bits for SHA1
  });

  it("generates unique secrets", () => {
    const secret1 = generateTotpSecret();
    const secret2 = generateTotpSecret();
    expect(secret1).not.toBe(secret2);
  });

  it("generates 6-digit TOTP codes", () => {
    const secret = generateTotpSecret();
    const code = generateTotpCode(secret);
    expect(code).toMatch(/^\d{6}$/);
  });

  it("verifies a correct TOTP code", () => {
    const secret = generateTotpSecret();
    const code = generateTotpCode(secret);
    expect(verifyTotpCode(secret, code)).toBe(true);
  });

  it("rejects an incorrect TOTP code", () => {
    const secret = generateTotpSecret();
    expect(verifyTotpCode(secret, "000000")).toBe(false);
  });

  it("rejects a code from a different secret", () => {
    const secret1 = generateTotpSecret();
    const secret2 = generateTotpSecret();
    const code = generateTotpCode(secret1);
    expect(verifyTotpCode(secret2, code)).toBe(false);
  });
});

describe("MFA Backup Codes", () => {
  it("generates the correct number of backup codes", () => {
    const codes = generateBackupCodes();
    expect(codes).toHaveLength(10);
  });

  it("generates unique backup codes", () => {
    const codes = generateBackupCodes();
    const unique = new Set(codes);
    expect(unique.size).toBe(codes.length);
  });

  it("generates codes of the correct length", () => {
    const codes = generateBackupCodes();
    codes.forEach((code) => {
      expect(code).toMatch(/^[A-Z2-7]{10}$/);
    });
  });

  it("verifies a valid backup code", () => {
    const codes = generateBackupCodes();
    expect(verifyBackupCode(codes, codes[0])).toBe(true);
  });

  it("rejects an invalid backup code", () => {
    const codes = generateBackupCodes();
    expect(verifyBackupCode(codes, "INVALID123")).toBe(false);
  });
});
