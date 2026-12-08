import { connection } from "next/server";
import { Suspense } from "react";

import { AppNav } from "@/components/app-nav";
import { Sidebar } from "@/components/sidebar";
import { requireSessionUser } from "@/lib/auth";

async function AppShell({ children }: { children: React.ReactNode }) {
  // Outside a private cache, so stop prerendering before reading the session:
  // an aborted Supabase fetch during prerender clears the session cookie.
  await connection();
  const user = await requireSessionUser();

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Sidebar (desktop only) */}
      <Sidebar role={user.role} email={user.email ?? ""} />

      {/* Main content area */}
      <div className="flex flex-1 flex-col lg:pl-64">
        {/* Top header (mobile only) */}
        <header className="flex items-center justify-between border-b bg-white px-4 py-3 lg:hidden">
          <span className="font-semibold text-brand-primary">RentLedger</span>
          <div className="flex items-center gap-3">
            <span className="max-w-32 truncate text-xs text-muted-foreground">{user.email}</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 py-6 pb-24 lg:pb-6">{children}</main>
      </div>

      {/* Bottom tabs (mobile only) */}
      <AppNav role={user.role} />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" aria-label="Loading" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

export const instant = false;
