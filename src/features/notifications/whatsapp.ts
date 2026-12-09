/**
 * WhatsApp Business API provider.
 * Uses Meta's WhatsApp Business Cloud API.
 * Requires approved message templates for production use.
 */

export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  apiVersion?: string;
}

export interface WhatsAppMessage {
  to: string; // Phone number in international format
  type: "template" | "text";
  template?: {
    name: string;
    language: { code: string };
    components?: Array<{
      type: string;
      parameters?: Array<{
        type: string;
        text?: string;
      }>;
    }>;
  };
  text?: {
    body: string;
  };
}

export interface WhatsAppResponse {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export function createWhatsAppProvider(): {
  send: (config: WhatsAppConfig, message: WhatsAppMessage) => Promise<WhatsAppResponse>;
} {
  const apiVersion = "v21.0";

  return {
    async send(config, message) {
      if (!config.accessToken || !config.phoneNumberId) {
        return { ok: false, error: "WhatsApp credentials not configured" };
      }

      try {
        const endpoint = `https://graph.facebook.com/${apiVersion}/${config.phoneNumberId}/messages`;

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            ...message,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          return {
            ok: false,
            error: errorData?.error?.message ?? `WhatsApp HTTP ${response.status}`,
          };
        }

        const data = await response.json();
        return { ok: true, messageId: data.messages?.[0]?.id };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "WhatsApp send failed",
        };
      }
    },
  };
}

/**
 * Check if WhatsApp templates are configured.
 * Templates must be pre-approved by Meta before use.
 */
export function isWhatsAppTemplateApproved(templateName: string): boolean {
  // In production, this would check Meta's template status
  // For now, return false until templates are approved
  const approvedTemplates = new Set<string>([
    // Add approved template names here after Meta approval
  ]);
  return approvedTemplates.has(templateName);
}
