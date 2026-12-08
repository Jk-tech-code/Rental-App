"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initializeMfa, verifyAndEnableMfa, disableMfa } from "@/features/auth/mfa-actions";
import type { ActionState } from "@/features/auth/action-state";

type MfaStep = "idle" | "initializing" | "show-secret" | "verifying" | "enabled";

export function MfaSetup() {
  const [step, setStep] = useState<MfaStep>("idle");
  const [secret, setSecret] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [state, setState] = useState<ActionState>({});
  const [isPending, startTransition] = useTransition();

  const handleInitialize = () => {
    startTransition(async () => {
      const result = await initializeMfa();
      if (result.error) {
        setState({ error: result.error });
      } else if (result.secret && result.backupCodes) {
        setSecret(result.secret);
        setBackupCodes(result.backupCodes);
        setStep("show-secret");
        setState({});
      }
    });
  };

  const handleVerify = (formData: FormData) => {
    startTransition(async () => {
      const result = await verifyAndEnableMfa(state, formData);
      setState(result);
      if (result.success) {
        setStep("enabled");
      }
    });
  };

  const handleDisable = (formData: FormData) => {
    startTransition(async () => {
      const result = await disableMfa(state, formData);
      setState(result);
      if (result.success) {
        setStep("idle");
        setSecret("");
        setBackupCodes([]);
        setCode("");
      }
    });
  };

  if (step === "idle") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Multi-factor authentication adds an extra layer of security to your account. You&apos;ll
          need an authenticator app like Google Authenticator or Microsoft Authenticator.
        </p>
        <Button onClick={handleInitialize} disabled={isPending}>
          {isPending ? "Initializing..." : "Enable MFA"}
        </Button>
        {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      </div>
    );
  }

  if (step === "show-secret") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Scan QR Code</h3>
          <p className="text-sm text-muted-foreground">
            Scan this QR code with your authenticator app, or enter the secret manually.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Secret Key</Label>
          <code className="block p-3 bg-muted rounded-md text-sm break-all">{secret}</code>
        </div>

        <div className="space-y-2">
          <Label>Backup Recovery Codes</Label>
          <p className="text-sm text-muted-foreground">
            Save these codes in a safe place. Each code can be used once if you lose access to your
            authenticator app.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {backupCodes.map((code, i) => (
              <code key={i} className="p-2 bg-muted rounded-md text-sm font-mono">
                {code}
              </code>
            ))}
          </div>
        </div>

        <form action={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Enter Verification Code</Label>
            <Input
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={isPending || code.length !== 6}>
            {isPending ? "Verifying..." : "Verify and Enable"}
          </Button>
        </form>
      </div>
    );
  }

  if (step === "enabled") {
    return (
      <div className="space-y-4">
        <div className="p-4 bg-green-50 border border-green-200 rounded-md">
          <p className="text-sm font-medium text-green-800">
            MFA is enabled! Your account is now protected with two-factor authentication.
          </p>
        </div>

        <form action={handleDisable} className="space-y-4 pt-4 border-t">
          <div className="space-y-2">
            <Label htmlFor="disable-code">Enter Code to Disable MFA</Label>
            <Input
              id="disable-code"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="000000"
              required
            />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" variant="destructive" disabled={isPending}>
            {isPending ? "Disabling..." : "Disable MFA"}
          </Button>
        </form>
      </div>
    );
  }

  return null;
}
