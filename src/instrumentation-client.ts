import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

// Sentry stays inert until a DSN is configured. No tenant names, phone numbers,
// notes or form bodies are attached to events.
if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
    dataCollection: { userInfo: false },
  });
}
