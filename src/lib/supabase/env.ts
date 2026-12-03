/**
 * Only the URL and publishable key are ever read in client code.
 * The secret/service-role key must stay server-only and is read elsewhere.
 */
export function getSupabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase configuration: set NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local",
    );
  }

  return { url, key };
}

/** Server-only: never import this from client code. */
export function getSupabaseAdminEnv(): { url: string; secretKey: string; appUrl: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!url || !secretKey) {
    throw new Error(
      "Missing Supabase admin configuration: set NEXT_PUBLIC_SUPABASE_URL and " +
        "SUPABASE_SECRET_KEY in .env.local (server-side only)",
    );
  }

  return { url, secretKey, appUrl };
}
