"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { sendReminders } from "../actions";

export function SendRemindersButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        className="min-h-11"
        onClick={() =>
          startTransition(async () => {
            const result = await sendReminders();
            setMessage(result.error ?? result.message ?? "Reminders processed");
          })
        }
      >
        {pending ? "Sending..." : "Send reminders now"}
      </Button>
      {message && (
        <p role="status" className="text-sm text-zinc-600">
          {message}
        </p>
      )}
    </div>
  );
}
