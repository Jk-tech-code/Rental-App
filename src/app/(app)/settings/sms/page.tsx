import type { Metadata } from "next";
import { Suspense } from "react";
import { formatKES } from "@/lib/money";

import { SendRemindersButton } from "@/features/notifications/components/send-reminders-button";
import { SmsSettingsForm } from "@/features/notifications/components/sms-settings-form";
import { TenantPrefToggle } from "@/features/notifications/components/tenant-pref-toggle";
import { getRecentSmsLog, getSmsSettings, getTenantPrefs } from "@/features/notifications/queries";

export const metadata: Metadata = { title: "SMS settings | RentLedger" };

async function SmsSettingsContent() {
  "use cache: private";
  const [settings, prefs, log] = await Promise.all([
    getSmsSettings(),
    getTenantPrefs(),
    getRecentSmsLog(),
  ]);

  return (
    <main className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">SMS reminders</h1>
      <p className="text-sm text-zinc-600">
        Credit balance: {formatKES(settings?.credit_balance ?? 0)} worth of SMS credits. Each
        reminder spends one credit. Failed sends are refunded.
      </p>

      <section className="rounded-lg border bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">Reminder rules</h2>
        <SmsSettingsForm settings={settings} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Per-tenant reminders</h2>
        <SendRemindersButton />
        {prefs.length === 0 ? (
          <p className="text-sm text-zinc-600">No active tenancies.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-white">
            {prefs.map((pref) => (
              <li key={pref.tenancy_id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{pref.tenant_name}</p>
                  <p className="text-xs text-zinc-600">
                    {pref.unit_label} · {pref.phone ?? "No phone"}
                    {pref.opted_out_at ? " · opted out" : ""}
                  </p>
                </div>
                <TenantPrefToggle tenancyId={pref.tenancy_id} initialEnabled={pref.sms_enabled} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Recent SMS">
        <h2 className="mb-3 text-lg font-semibold">Recent SMS</h2>
        {log.length === 0 ? (
          <p className="text-sm text-zinc-600">No messages sent yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-white">
            {log.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span>{entry.reminder_kind ?? "manual"}</span>
                <span className={entry.status === "sent" ? "text-green-700" : "text-red-600"}>
                  {entry.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function SmsSettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" aria-label="Loading" />}>
      <SmsSettingsContent />
    </Suspense>
  );
}
