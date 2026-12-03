import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in | RentLedger" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-50 p-6">
      <div className="w-full max-w-sm rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">RentLedger</h1>
        <p className="mb-6 mt-1 text-sm text-zinc-600">Sign in to manage rent</p>
        <LoginForm />
      </div>
    </main>
  );
}
