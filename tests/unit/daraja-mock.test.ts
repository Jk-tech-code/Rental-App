import { describe, expect, it } from "vitest";

import { MockDarajaProvider } from "@/features/payments/daraja/mock";
import type { DarajaConfig } from "@/features/payments/daraja/types";

const mockConfig: DarajaConfig = {
  landlordId: "test-landlord-id",
  provider: "daraja",
  shortcodeType: "paybill",
  shortcode: "174379",
  consumerKey: "test-key",
  consumerSecret: "test-secret",
  passkey: "test-passkey",
  callbackUrl: "https://example.com/callback",
  isActive: true,
};

describe("MockDarajaProvider", () => {
  const provider = new MockDarajaProvider();

  it("generates access tokens", async () => {
    const token = await provider.getAccessToken(mockConfig);
    expect(token.accessToken).toBeTruthy();
    expect(token.expiresIn).toBe(3599);
  });

  it("caches access tokens", async () => {
    const token1 = await provider.getAccessToken(mockConfig);
    const token2 = await provider.getAccessToken(mockConfig);
    expect(token1.accessToken).toBe(token2.accessToken);
  });

  it("initiates STK push with valid parameters", async () => {
    const response = await provider.initStkPush(mockConfig, {
      amount: 1000,
      partyB: "174379",
      phoneNumber: "254712345678",
      accountReference: "tenancy-123",
      transactionDesc: "Rent payment",
    });

    expect(response.ResponseCode).toBe("0");
    expect(response.CheckoutRequestID).toBeTruthy();
    expect(response.MerchantRequestID).toBeTruthy();
  });

  it("rejects invalid amounts", async () => {
    await expect(
      provider.initStkPush(mockConfig, {
        amount: -100,
        partyB: "174379",
        phoneNumber: "254712345678",
        accountReference: "tenancy-123",
        transactionDesc: "Rent payment",
      }),
    ).rejects.toThrow("Amount must be a positive integer in KES");
  });

  it("rejects invalid phone numbers", async () => {
    await expect(
      provider.initStkPush(mockConfig, {
        amount: 1000,
        partyB: "174379",
        phoneNumber: "12345",
        accountReference: "tenancy-123",
        transactionDesc: "Rent payment",
      }),
    ).rejects.toThrow("Invalid Kenyan phone number format");
  });

  it("queries STK status", async () => {
    const response = await provider.queryStkStatus(mockConfig, "checkout-123");
    expect(response.ResponseCode).toBe("0");
    expect(response.CheckoutRequestID).toBe("checkout-123");
    expect(response.ResultCode).toBe(0);
  });

  it("verifies a successful callback", async () => {
    const callback = {
      Body: {
        stkCallback: {
          MerchantRequestID: "merchant-123",
          CheckoutRequestID: "checkout-123",
          ResultCode: 0,
          ResultDesc: "Success",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 1000 },
              { Name: "MpesaReceiptNumber", Value: "MOCK123456" },
              { Name: "PhoneNumber", Value: 254712345678 },
              { Name: "TransactionDate", Value: 1765219200 }, // 2025-12-08 12:00:00 UTC
            ],
          },
        },
      },
    };

    const result = await provider.verifyCallback(callback);
    expect(result.amount).toBe(1000);
    expect(result.mpesaReceiptNumber).toBe("MOCK123456");
    expect(result.phoneNumber).toBe("254712345678");
  });

  it("rejects a failed callback", async () => {
    const callback = {
      Body: {
        stkCallback: {
          MerchantRequestID: "merchant-123",
          CheckoutRequestID: "checkout-123",
          ResultCode: 1032,
          ResultDesc: "Request cancelled by user",
        },
      },
    };

    await expect(provider.verifyCallback(callback)).rejects.toThrow("Payment failed");
  });
});
