import { z } from "zod";

export const yearlyRollupSchema = z.object({
  year: z.number().int().min(2020).max(2100),
});

export type YearlyRollupInput = z.infer<typeof yearlyRollupSchema>;

export interface YearlyRollup {
  year: number;
  totalExpected: number;
  totalCollected: number;
  totalExpenses: number;
  netIncome: number;
  collectionRate: number;
  monthlyData: Array<{
    month: number;
    expected: number;
    collected: number;
    expenses: number;
  }>;
  topExpenseCategories: Array<{
    category: string;
    total: number;
  }>;
}
