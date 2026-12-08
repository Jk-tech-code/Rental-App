import type { Metadata } from "next";

import { MfaSetup } from "@/features/auth/components/mfa-setup";

export const metadata: Metadata = {
  title: "Multi-Factor Authentication",
};

export default function MfaPage() {
  return (
    <div className="container max-w-2xl py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Multi-Factor Authentication</h1>
        <p className="text-muted-foreground mt-2">
          Secure your account with an additional verification step.
        </p>
      </div>

      <MfaSetup />
    </div>
  );
}
