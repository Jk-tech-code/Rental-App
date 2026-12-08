"use server";

import { z } from "zod";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { generateBackupCodes, generateTotpSecret, verifyBackupCode, verifyTotpCode } from "./mfa";

const verifySchema = z.object({
  code: z
    .string()
    .min(6)
    .max(6)
    .regex(/^\d{6}$/, "Code must be 6 digits"),
});

/**
 * Initialize MFA for the current user.
 * Returns the TOTP secret and backup codes for the user to save.
 */
export async function initializeMfa(): Promise<ActionState> {
  const user = await requireSessionUser();

  const supabase = await createClient();

  // Check if MFA is already enabled
  const { data: existing } = await supabase
    .from("mfa_settings")
    .select("mfa_enabled")
    .eq("user_id", user.id)
    .single();

  if (existing?.mfa_enabled) {
    return { error: "MFA is already enabled" };
  }

  // Generate secret and backup codes
  const secret = generateTotpSecret();
  const backupCodes = generateBackupCodes();

  // Store in database (secret is encrypted at rest by Supabase)
  const { error } = await supabase.from("mfa_settings").upsert({
    user_id: user.id,
    mfa_enabled: false, // Not enabled until verified
    totp_secret: secret,
    backup_codes: backupCodes,
  });

  if (error) {
    return { error: "Failed to initialize MFA" };
  }

  return {
    success: true,
    secret,
    backupCodes,
    message: "Save these backup codes in a safe place. You won't see them again.",
  };
}

/**
 * Verify a TOTP code and enable MFA.
 */
export async function verifyAndEnableMfa(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireSessionUser();

  const parsed = verifySchema.safeParse({
    code: formData.get("code"),
  });

  if (!parsed.success) {
    return { error: "Invalid code format. Enter the 6-digit code from your authenticator app." };
  }

  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("mfa_settings")
    .select("totp_secret")
    .eq("user_id", user.id)
    .single();

  if (!settings?.totp_secret) {
    return { error: "MFA not initialized. Please start the setup process." };
  }

  if (!verifyTotpCode(settings.totp_secret, parsed.data.code)) {
    return { error: "Invalid code. Please try again." };
  }

  // Enable MFA
  const { error } = await supabase
    .from("mfa_settings")
    .update({ mfa_enabled: true, last_used_at: new Date().toISOString() })
    .eq("user_id", user.id);

  if (error) {
    return { error: "Failed to enable MFA" };
  }

  return { success: true, message: "MFA enabled successfully!" };
}

/**
 * Verify TOTP code during login (when MFA is enabled).
 */
export async function verifyMfaLogin(
  code: string,
): Promise<{ valid: boolean; usedBackup?: boolean }> {
  const user = await requireSessionUser();

  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("mfa_settings")
    .select("totp_secret, backup_codes, mfa_enabled")
    .eq("user_id", user.id)
    .single();

  if (!settings?.mfa_enabled || !settings.totp_secret) {
    return { valid: true }; // MFA not enabled, no verification needed
  }

  // Try TOTP code first
  if (verifyTotpCode(settings.totp_secret, code)) {
    await supabase
      .from("mfa_settings")
      .update({ last_used_at: new Date().toISOString() })
      .eq("user_id", user.id);
    return { valid: true };
  }

  // Try backup code
  if (verifyBackupCode(settings.backup_codes ?? [], code)) {
    // Remove used backup code
    const remaining = (settings.backup_codes ?? []).filter((c) => c !== code);
    await supabase
      .from("mfa_settings")
      .update({
        backup_codes: remaining,
        last_used_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);
    return { valid: true, usedBackup: true };
  }

  return { valid: false };
}

/**
 * Disable MFA (requires current TOTP code).
 */
export async function disableMfa(prevState: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireSessionUser();

  const parsed = verifySchema.safeParse({
    code: formData.get("code"),
  });

  if (!parsed.success) {
    return { error: "Invalid code format." };
  }

  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("mfa_settings")
    .select("totp_secret")
    .eq("user_id", user.id)
    .single();

  if (!settings?.totp_secret) {
    return { error: "MFA not initialized." };
  }

  if (!verifyTotpCode(settings.totp_secret, parsed.data.code)) {
    return { error: "Invalid code." };
  }

  const { error } = await supabase
    .from("mfa_settings")
    .update({ mfa_enabled: false, totp_secret: null, backup_codes: [] })
    .eq("user_id", user.id);

  if (error) {
    return { error: "Failed to disable MFA" };
  }

  return { success: true, message: "MFA disabled successfully." };
}
