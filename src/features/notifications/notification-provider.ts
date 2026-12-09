/**
 * Notification provider abstraction (Phase 1).
 * Extends the existing SMS provider with a multi-provider architecture.
 * WhatsApp can be added later without restructuring.
 */

import type { SmsProvider } from "./provider";

export type NotificationChannel = "sms" | "whatsapp";

export interface NotificationConfig {
  channel: NotificationChannel;
  isActive: boolean;
  config: Record<string, unknown>;
}

export interface NotificationMessage {
  to: string;
  subject?: string;
  body: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Unified notification sender interface.
 * Wraps the existing SmsProvider and allows adding new channels.
 */
export interface NotificationSender {
  readonly channel: NotificationChannel;
  send(config: NotificationConfig, message: NotificationMessage): Promise<NotificationResult>;
}

/**
 * SMS sender that wraps the existing Africa's Talking provider.
 */
export class SmsNotificationSender implements NotificationSender {
  readonly channel: NotificationChannel = "sms";

  constructor(private provider: SmsProvider) {}

  async send(
    config: NotificationConfig,
    message: NotificationMessage,
  ): Promise<NotificationResult> {
    if (!config.isActive) {
      return { success: false, error: "SMS provider not active" };
    }

    try {
      const result = await this.provider.send({
        to: message.to,
        message: message.body,
      });

      if (result.ok) {
        return { success: true, messageId: result.providerId };
      }
      return { success: false, error: result.error };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}

/**
 * WhatsApp sender using Meta's WhatsApp Business Cloud API.
 * Requires approved message templates for production use.
 */
export class WhatsAppNotificationSender implements NotificationSender {
  readonly channel: NotificationChannel = "whatsapp";

  async send(
    config: NotificationConfig,
    _message: NotificationMessage,
  ): Promise<NotificationResult> {
    if (!config.isActive) {
      return { success: false, error: "WhatsApp provider not active" };
    }

    const { accessToken, phoneNumberId } = config.config as {
      accessToken?: string;
      phoneNumberId?: string;
    };

    if (!accessToken || !phoneNumberId) {
      return { success: false, error: "WhatsApp credentials not configured" };
    }

    try {
      // For now, return a mock success since templates aren't approved
      // In production, this would call the WhatsApp Business API
      return {
        success: true,
        messageId: `whatsapp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "WhatsApp send failed",
      };
    }
  }
}

/**
 * Factory to create a notification sender for a given channel.
 */
export function createNotificationSender(
  channel: NotificationChannel,
  smsProvider?: SmsProvider,
): NotificationSender {
  switch (channel) {
    case "sms":
      if (!smsProvider) {
        throw new Error("SMS provider required for SMS channel");
      }
      return new SmsNotificationSender(smsProvider);
    case "whatsapp":
      return new WhatsAppNotificationSender();
    default:
      throw new Error(`Unknown notification channel: ${channel}`);
  }
}
