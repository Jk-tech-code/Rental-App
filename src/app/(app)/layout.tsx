import { connection } from "next/server";
import { Suspense } from "react";

import Link from "next/link";

import { AppNav } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";
import { requireSessionUser } from "@/lib/auth";

async function AppShell({ children }: { children: React.ReactNode }) {
  // Outside a private cache, so stop prerendering before reading the session:
  // an aborted Supabase fetch during prerender clears the session cookie.
  await connection();
  const user = await requireSessionUser();

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-50">
      <header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-3">
        <span className="font-semibold">RentLedger</span>
        <div className="flex items-center gap-3">
          <Link href="/settings/sms" className="text-xs underline">
            SMS
          </Link>
          <span className="max-w-40 truncate text-xs text-zinc-600">{user.email}</span>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="flex-1 px-4 py-6 pb-24">{children}</main>
      <AppNav role={user.role} />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

export const instant = false;
