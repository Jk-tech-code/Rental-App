export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  success?: boolean;
  message?: string;
  pdfs?: Array<{ buildingName: string; pdf: string }>;
  mri?: {
    grossRent: number;
    taxAmount: number;
    taxRate: number;
    period: string;
    filingDeadline: string;
    disclaimer: string;
  };
  secret?: string;
  backupCodes?: string[];
  stkRequestId?: string;
  paymentUrl?: string;
};

export const initialActionState: ActionState = {};
