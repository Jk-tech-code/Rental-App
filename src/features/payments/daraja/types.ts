/**
 * Daraja M-Pesa integration types and interfaces.
 * Multi-tenant: each organization (landlord) has their own payment config.
 * Never hardcode shortcodes or credentials.
 */

export type ShortcodeType = "paybill" | "till";

export interface DarajaConfig {
  landlordId: string;
  provider: "daraja";
  shortcodeType: ShortcodeType;
  shortcode: string;
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  callbackUrl: string;
  isActive: boolean;
  verifiedAt?: string;
}

export interface DarajaAccessToken {
  accessToken: string;
  expiresIn: number; // seconds
}

export interface StkPushRequest {
  businessShortCode: string;
  passkey: string;
  amount: number; // integer KES
  partyB: string;
  phoneNumber: string;
  callBackUrl: string;
  accountReference: string; // tenancy ID or payment reference
  transactionDesc: string;
}

export interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

export interface StkQueryRequest {
  businessShortCode: string;
  passkey: string;
  checkoutRequestId: string;
}

export interface StkQueryResponse {
  ResponseCode: string;
  ResponseDescription: string;
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: number;
  ResultDesc: string;
  CallbackMetadata?: {
    Item: Array<{
      Name: string;
      Value?: string | number;
    }>;
  };
}

export interface DarajaCallback {
  Body: {
    stkCallback: {
      MerchantRequestID: string;
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: {
        Item: Array<{
          Name: string;
          Value?: string | number;
        }>;
      };
    };
  };
}

/**
 * Payment provider abstraction interface.
 * Allows adding new providers (Paystack, etc.) without restructuring.
 */
export interface PaymentProvider {
  readonly name: string;
  initStkPush(
    config: DarajaConfig,
    request: Omit<StkPushRequest, "businessShortCode" | "passkey" | "callBackUrl">,
  ): Promise<StkPushResponse>;
  queryStkStatus(config: DarajaConfig, checkoutRequestId: string): Promise<StkQueryResponse>;
  verifyCallback(callback: DarajaCallback): Promise<VerifiedPayment>;
}

export interface VerifiedPayment {
  checkoutRequestId: string;
  merchantRequestId: string;
  amount: number; // integer KES
  mpesaReceiptNumber: string;
  phoneNumber: string;
  transactionDate: string; // ISO string
  resultCode: number;
  resultDesc: string;
}
