"use client";

import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface YearlyRollup {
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

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function YearlyReport() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<YearlyRollup | null>(null);
  const [loading, setLoading] = useState(true);
  const [years, setYears] = useState<number[]>([]);

  useEffect(() => {
    async function loadYears() {
      try {
        const { getAvailableYears } = await import("@/features/reports/actions");
        const availableYears = await getAvailableYears();
        setYears(availableYears);
        if (availableYears.length > 0 && !availableYears.includes(year)) {
          setYear(availableYears[0]);
        }
      } catch {
        setYears([new Date().getFullYear()]);
      }
    }
    loadYears();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const { getYearlyRollup } = await import("@/features/reports/actions");
        const result = await getYearlyRollup(year);
        setData(result);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [year]);

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-muted-foreground">No data available for {year}</div>
    );
  }

  const maxMonthly = Math.max(
    ...data.monthlyData.map((m) => Math.max(m.collected, m.expected, m.expenses)),
    1,
  );

  return (
    <div className="space-y-6">
      {/* Year selector */}
      <div className="flex items-center gap-2">
        <label htmlFor="year-select" className="text-sm font-medium">
          Year:
        </label>
        <select
          id="year-select"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">KES {data.totalCollected.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              of KES {data.totalExpected.toLocaleString()} expected
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Income</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${data.netIncome >= 0 ? "text-green-600" : "text-red-600"}`}
            >
              KES {data.netIncome.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">after expenses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">KES {data.totalExpenses.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Collection Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.collectionRate}%</div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand-primary"
                style={{ width: `${data.collectionRate}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly chart */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-48 items-end gap-2">
            {data.monthlyData.map((month) => (
              <div key={month.month} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-col gap-0.5">
                  <div
                    className="w-full rounded-t bg-brand-primary"
                    style={{
                      height: `${(month.collected / maxMonthly) * 100}%`,
                      minHeight: "2px",
                    }}
                    title={`Collected: KES ${month.collected.toLocaleString()}`}
                  />
                  <div
                    className="w-full bg-muted-foreground/30"
                    style={{
                      height: `${(month.expenses / maxMonthly) * 100}%`,
                      minHeight: "2px",
                    }}
                    title={`Expenses: KES ${month.expenses.toLocaleString()}`}
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                  {MONTH_NAMES[month.month - 1]}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-brand-primary" />
              <span>Collected</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-muted-foreground/30" />
              <span>Expenses</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top expense categories */}
      {data.topExpenseCategories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Top Expense Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.topExpenseCategories.map((cat) => (
                <div key={cat.category} className="flex items-center justify-between">
                  <span className="capitalize">{cat.category}</span>
                  <span className="font-semibold">KES {cat.total.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
