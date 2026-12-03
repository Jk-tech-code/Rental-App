import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getSessionUser } from "@/lib/auth";

async function HomeRedirect() {
  const user = await getSessionUser();
  redirect(user ? "/dashboard" : "/login");
  return null;
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <HomeRedirect />
    </Suspense>
  );
}

export const instant = false;
