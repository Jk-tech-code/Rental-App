/**
 * Notification boundary. Swap this implementation without changing the
 * reminder logic. Credentials are server-only env vars.
 */
export interface SmsProvider {
  send(input: { to: string; message: string }): Promise<{
    ok: boolean;
    providerId?: string;
    error?: string;
  }>;
}

export function createAfricasTalkingProvider(): SmsProvider {
  const username = process.env.AFRICASTALKING_USERNAME;
  const apiKey = process.env.AFRICASTALKING_API_KEY;
  const senderId = process.env.AFRICASTALKING_SENDER_ID;
  const isSandbox = process.env.AFRICASTALKING_ENV !== "production";

  if (!username || !apiKey) {
    throw new Error("Africa's Talking credentials are not configured");
  }

  const endpoint = isSandbox
    ? "https://api.sandbox.africastalking.com/version1/messaging"
    : "https://api.africastalking.com/version1/messaging";

  return {
    async send({ to, message }) {
      try {
        const body = new URLSearchParams({ username, to, message });
        if (senderId) body.set("from", senderId);

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            apiKey,
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        });

        if (!response.ok) {
          return { ok: false, error: `Africa's Talking HTTP ${response.status}` };
        }

        const data = (await response.json()) as {
          SMSMessageData?: { Recipients?: Array<{ status?: string; messageId?: string }> };
        };
        const recipient = data.SMSMessageData?.Recipients?.[0];
        if (!recipient || recipient.status !== "Success") {
          return { ok: false, error: "Africa's Talking rejected the message" };
        }

        return { ok: true, providerId: recipient.messageId };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "SMS send failed",
        };
      }
    },
  };
}
