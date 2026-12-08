import { describe, expect, it } from "vitest";

import {
  getPaymentProvider,
  initiateStkPush,
  queryStkStatus,
} from "@/features/payments/daraja/service";
import type { DarajaConfig } from "@/features/payments/daraja/types";

const mockConfig: DarajaConfig = {
  landlordId: "test-landlord",
  provider: "daraja",
  shortcodeType: "paybill",
  shortcode: "174379",
  consumerKey: "test-key",
  consumerSecret: "test-secret",
  passkey: "test-passkey",
  callbackUrl: "https://example.com/callback",
  isActive: true,
};

describe("Daraja Service", () => {
  it("returns mock provider when config is null", () => {
    const provider = getPaymentProvider(null);
    expect(provider.name).toBe("daraja-mock");
  });

  it("returns mock provider when config is not active", () => {
    const inactiveConfig = { ...mockConfig, isActive: false };
    const provider = getPaymentProvider(inactiveConfig);
    expect(provider.name).toBe("daraja-mock");
  });

  it("returns mock provider when config is active", () => {
    const provider = getPaymentProvider(mockConfig);
    expect(provider.name).toBe("daraja-mock");
  });

  it("initiates STK push with valid parameters", async () => {
    const response = await initiateStkPush(mockConfig, {
      amount: 1000,
      phoneNumber: "254712345678",
      accountReference: "tenancy-123",
      transactionDesc: "Rent payment",
    });

    expect(response.ResponseCode).toBe("0");
    expect(response.CheckoutRequestID).toBeTruthy();
  });

  it("uses default shortcode when config is null", async () => {
    const response = await initiateStkPush(null, {
      amount: 1000,
      phoneNumber: "254712345678",
      accountReference: "tenancy-123",
      transactionDesc: "Rent payment",
    });

    expect(response.ResponseCode).toBe("0");
  });

  it("queries STK status", async () => {
    const response = await queryStkStatus(mockConfig, "checkout-123");
    expect(response.ResponseCode).toBe("0");
    expect(response.CheckoutRequestID).toBe("checkout-123");
  });

  it("queries STK status with null config", async () => {
    const response = await queryStkStatus(null, "checkout-123");
    expect(response.ResponseCode).toBe("0");
  });
});
