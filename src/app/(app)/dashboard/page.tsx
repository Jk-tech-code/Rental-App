import { requireSessionUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireSessionUser();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-sm text-zinc-600">
        Signed in as {user.email ?? "unknown"} ({user.role ?? "no role"}). Rent summary arrives in
        Phase 5.
      </p>
    </section>
  );
}

export const instant = false;
