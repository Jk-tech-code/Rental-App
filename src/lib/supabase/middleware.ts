import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import type { Database } from "@/types/database";

import { getSupabaseEnv } from "./env";

/**
 * Refreshes the Supabase session and copies refreshed cookies onto both the
 * request and the response. Called from src/proxy.ts on Next.js 16+.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, key } = getSupabaseEnv();
  const supabase = createServerClient<Database>(url, key, {
    cookieOptions: {
      secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false,
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // This call refreshes the token when needed; do not remove it.
  await supabase.auth.getUser();

  return response;
}
