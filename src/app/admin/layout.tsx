import { Suspense } from "react";

import { requireSuperAdmin } from "@/lib/auth";

async function AdminShell({ children }: { children: React.ReactNode }) {
  await requireSuperAdmin();
  return <div className="min-h-dvh bg-zinc-50 p-6">{children}</div>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

export const instant = false;
