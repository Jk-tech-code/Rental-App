import { connection } from "next/server";

import { AdminForms } from "@/features/auth/components/admin-forms";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  await connection();
  const supabase = await createClient();
  const { data: landlords } = await supabase.from("landlords").select("id, name").order("name");

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Admin</h1>
        <a href="/dashboard" className="text-sm underline">
          Back to dashboard
        </a>
      </header>

      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold">Landlords</h2>
        {landlords && landlords.length > 0 ? (
          <ul className="divide-y">
            {landlords.map((landlord) => (
              <li key={landlord.id} className="py-2 text-sm">
                {landlord.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-600">No landlords yet.</p>
        )}
      </section>

      <AdminForms landlords={landlords ?? []} />
    </main>
  );
}

export const instant = false;
