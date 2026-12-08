/**
 * Mock Daraja implementation for testing and development.
 * Never initiates real payments. Always returns simulated responses.
 */

import type {
  DarajaCallback,
  DarajaConfig,
  DarajaAccessToken,
  PaymentProvider,
  StkPushRequest,
  StkPushResponse,
  StkQueryResponse,
  VerifiedPayment,
} from "./types";

export class MockDarajaProvider implements PaymentProvider {
  readonly name = "daraja-mock";

  private tokenCache: { token: DarajaAccessToken; expiresAt: number } | null = null;

  async getAccessToken(_config: DarajaConfig): Promise<DarajaAccessToken> {
    // Simulate token expiry
    if (this.tokenCache && Date.now() < this.tokenCache.expiresAt) {
      return this.tokenCache.token;
    }

    const token: DarajaAccessToken = {
      accessToken: `mock_token_${Date.now()}`,
      expiresIn: 3599,
    };

    this.tokenCache = {
      token,
      expiresAt: Date.now() + (token.expiresIn - 60) * 1000,
    };

    return token;
  }

  async initStkPush(
    _config: DarajaConfig,
    request: Omit<StkPushRequest, "businessShortCode" | "passkey" | "callBackUrl">,
  ): Promise<StkPushResponse> {
    // Validate amount is positive integer
    if (request.amount <= 0 || !Number.isInteger(request.amount)) {
      throw new Error("Amount must be a positive integer in KES");
    }

    // Validate phone number format (Kenyan)
    if (!/^254[17]\d{8}$/.test(request.phoneNumber)) {
      throw new Error("Invalid Kenyan phone number format");
    }

    const checkoutRequestId = `ws_CO_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    return {
      MerchantRequestID: `mock_merchant_${Date.now()}`,
      CheckoutRequestID: checkoutRequestId,
      ResponseCode: "0",
      ResponseDescription: "Success. Request accepted for processing",
      CustomerMessage: "Success. Request accepted for processing",
    };
  }

  async queryStkStatus(
    _config: DarajaConfig,
    checkoutRequestId: string,
  ): Promise<StkQueryResponse> {
    // Simulate a successful payment for testing
    return {
      ResponseCode: "0",
      ResponseDescription: "The service request has been accepted successfully",
      MerchantRequestID: `mock_merchant_${Date.now()}`,
      CheckoutRequestID: checkoutRequestId,
      ResultCode: 0,
      ResultDesc: "The service request is processed successfully.",
      CallbackMetadata: {
        Item: [
          { Name: "Amount", Value: 1000 },
          { Name: "MpesaReceiptNumber", Value: `MOCK${Date.now()}` },
          { Name: "PhoneNumber", Value: 254712345678 },
          { Name: "TransactionDate", Value: Number(Date.now().toString().slice(0, 10)) },
          { Name: "TransactionReference", Value: checkoutRequestId },
        ],
      },
    };
  }

  async verifyCallback(callback: DarajaCallback): Promise<VerifiedPayment> {
    const stkCallback = callback.Body.stkCallback;

    if (stkCallback.ResultCode !== 0) {
      throw new Error(`Payment failed: ${stkCallback.ResultDesc}`);
    }

    const metadata = stkCallback.CallbackMetadata?.Item ?? [];
    const getVal = (name: string) => metadata.find((i) => i.Name === name)?.Value;

    const amount = Number(getVal("Amount"));
    const mpesaReceiptNumber = String(getVal("MpesaReceiptNumber"));
    const phoneNumber = String(getVal("PhoneNumber"));
    const transactionDate = String(getVal("TransactionDate"));

    if (!amount || !mpesaReceiptNumber || !phoneNumber) {
      throw new Error("Invalid callback metadata");
    }

    return {
      checkoutRequestId: stkCallback.CheckoutRequestID,
      merchantRequestId: stkCallback.MerchantRequestID,
      amount: Math.round(amount), // Ensure integer KES
      mpesaReceiptNumber,
      phoneNumber,
      transactionDate: new Date(Number(transactionDate) * 1000).toISOString(),
      resultCode: stkCallback.ResultCode,
      resultDesc: stkCallback.ResultDesc,
    };
  }
}

export const mockDaraja = new MockDarajaProvider();
