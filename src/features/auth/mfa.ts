/**
 * TOTP-based MFA utilities for superadmin.
 * Compatible with Google Authenticator and Microsoft Authenticator.
 */

import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BACKUP_CODE_LENGTH = 10;
const BACKUP_CODE_COUNT = 10;

/**
 * Generate a random TOTP secret (base32 encoded).
 */
export function generateTotpSecret(): string {
  const bytes = randomBytes(20); // 160 bits for SHA1
  let secret = "";
  for (let i = 0; i < bytes.length; i++) {
    secret += BASE32_ALPHABET[bytes[i] % 32];
  }
  return secret;
}

/**
 * Generate backup recovery codes.
 */
export function generateBackupCodes(): string[] {
  const codes: string[] = [];
  for (let i = 0; i < BACKUP_CODE_COUNT; i++) {
    const bytes = randomBytes(BACKUP_CODE_LENGTH);
    let code = "";
    for (let j = 0; j < BACKUP_CODE_LENGTH; j++) {
      code += BASE32_ALPHABET[bytes[j] % 32];
    }
    codes.push(code);
  }
  return codes;
}

/**
 * Decode base32 secret to buffer.
 */
function base32Decode(secret: string): Buffer {
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const char of cleaned) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) continue;
    bits += index.toString(2).padStart(5, "0");
  }

  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

/**
 * Generate TOTP code for a given secret and time.
 * Compatible with RFC 6238 (Google Authenticator, Microsoft Authenticator).
 */
export function generateTotpCode(
  secret: string,
  timeStep: number = 30,
  digits: number = 6,
): string {
  const key = base32Decode(secret);
  const time = Math.floor(Date.now() / 1000 / timeStep);

  // Convert time to 8-byte buffer (big-endian)
  const timeBuffer = Buffer.alloc(8);
  timeBuffer.writeBigUInt64BE(BigInt(time));

  // HMAC-SHA1
  const hmac = createHmac("sha1", key);
  hmac.update(timeBuffer);
  const hash = hmac.digest();

  // Dynamic truncation
  const offset = hash[hash.length - 1] & 0x0f;
  const code =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);

  // Generate OTP
  return (code % Math.pow(10, digits)).toString().padStart(digits, "0");
}

/**
 * Verify a TOTP code against a secret.
 * Allows ±1 time step for clock drift.
 */
export function verifyTotpCode(secret: string, code: string, timeStep: number = 30): boolean {
  const now = Math.floor(Date.now() / 1000 / timeStep);

  // Check current time step and ±1 for drift
  for (let i = -1; i <= 1; i++) {
    const time = now + i;
    const timeBuffer = Buffer.alloc(8);
    timeBuffer.writeBigUInt64BE(BigInt(time));

    const key = base32Decode(secret);
    const hmac = createHmac("sha1", key);
    hmac.update(timeBuffer);
    const hash = hmac.digest();

    const offset = hash[hash.length - 1] & 0x0f;
    const expectedCode =
      ((hash[offset] & 0x7f) << 24) |
      ((hash[offset + 1] & 0xff) << 16) |
      ((hash[offset + 2] & 0xff) << 8) |
      (hash[offset + 3] & 0xff);

    const expectedStr = (expectedCode % Math.pow(10, 6)).toString().padStart(6, "0");

    if (timingSafeEqual(Buffer.from(expectedStr), Buffer.from(code))) {
      return true;
    }
  }

  return false;
}

/**
 * Verify a backup code.
 */
export function verifyBackupCode(backupCodes: string[], code: string): boolean {
  return backupCodes.some((backup) => timingSafeEqual(Buffer.from(backup), Buffer.from(code)));
}

/**
 * Generate otpauth URI for QR code scanning.
 */
export function generateOtpauthUri(
  secret: string,
  accountName: string,
  issuer: string = "RentLedger",
): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}
