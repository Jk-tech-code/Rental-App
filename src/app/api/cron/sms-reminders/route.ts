import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { createAfricasTalkingProvider } from "@/features/notifications/provider";
import { sendRemindersForLandlord } from "@/features/notifications/send";
import type { Database } from "@/types/database";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !header.startsWith("Bearer ")) return false;

  const provided = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Server configuration missing" }, { status: 500 });
  }

  const supabase = createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: settings, error } = await supabase
    .from("sms_settings")
    .select("landlord_id")
    .eq("enabled", true);
  if (error) return NextResponse.json({ error: "Could not read settings" }, { status: 500 });

  const provider = createAfricasTalkingProvider();
  const asOf = new Date().toISOString().slice(0, 10);
  const results = [];
  for (const setting of settings ?? []) {
    const result = await sendRemindersForLandlord(supabase, provider, setting.landlord_id, asOf);
    results.push({ landlordId: setting.landlord_id, ...result });
  }

  return NextResponse.json({ processed: results.length, results });
}
