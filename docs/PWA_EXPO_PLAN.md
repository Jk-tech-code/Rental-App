# PWA and Expo Mobile App Plan

> Status: planning only. No Expo work starts until the web MVP is piloted.

## Current PWA status (Phase 7)

- `public/manifest.json` with standalone display, maskable icons, brand theme color.
- Service worker at `public/sw.js` for basic offline caching.
- Meta tags in root layout: theme-color, apple-mobile-web-app-capable.
- Installable from the browser on Android and iOS (Safari "Add to Home Screen").

### PWA gaps before store-quality install

1. **Offline shell** — cache the app shell and static assets; show a graceful
   offline page for dynamic routes (Supabase data requires network).
2. **Push notifications** — Web Push with VAPID keys; reuse the notification
   provider abstraction (`src/features/notifications/`).
3. **iOS constraints** — iOS does not support Web Push for installed PWAs
   reliably; a native wrapper is the fallback.
4. **Update flow** — prompt users to reload when a new service worker is
   waiting.

## Expo plan (native mobile)

**When:** after the paid pilot proves retention. The web app is the source of
truth; Expo reuses it before it replaces it.

### Recommended path: Expo + react-native-webview first

1. **Week 1-2:** Expo app that wraps the existing Next.js app in a
   `react-native-webview` with shared auth cookies/session. Fastest path to
   App Store / Play Store presence without rewriting features.
2. **Week 3-4:** Replace critical screens (dashboard, payments, record
   payment) with native RN components using the same Supabase project and
   server actions via REST.
3. **Later:** Full native app if WebView performance or offline needs demand it.

### Architecture rules

- One Supabase project; RLS is the security boundary for both clients.
- Money stays integer KES (`src/lib/money.ts` logic mirrored in RN).
- Server actions remain the business-logic entry point; the RN app calls the
  same HTTP endpoints — no duplicated rules.
- Push: Expo Notifications (APNs/FCM) implements the same `NotificationSender`
  contract as SMS/WhatsApp.

### Store requirements

- Apple: developer account, privacy policy URL, screenshots, DUNS number.
- Google: developer account ($25 one-time), signing key, data-safety form.
- Both: real payment flows only with verified credentials (no sandbox noise
  in production reviews).

## Decision

- **Now:** keep improving the PWA; do not start Expo until pilot feedback
  justifies store distribution.
- **Trigger to start:** pilot landlord asks for offline entry recording or
  store-installed app, or PWA push proves insufficient.
