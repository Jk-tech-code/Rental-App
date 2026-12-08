import { listExpenses } from "@/features/expenses/actions";

const categoryColors: Record<string, string> = {
  maintenance: "bg-blue-100 text-blue-800",
  repair: "bg-yellow-100 text-yellow-800",
  utility: "bg-green-100 text-green-800",
  insurance: "bg-purple-100 text-purple-800",
  tax: "bg-red-100 text-red-800",
  other: "bg-gray-100 text-gray-800",
};

export async function ExpenseList() {
  const expenses = await listExpenses();

  if (expenses.length === 0) {
    return (
      <div className="rounded-lg border p-8 text-center text-muted-foreground">
        No expenses recorded yet.
      </div>
    );
  }

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-muted p-4">
        <div className="text-sm text-muted-foreground">Total Expenses</div>
        <div className="text-2xl font-bold">KES {total.toLocaleString()}</div>
      </div>

      <div className="space-y-2">
        {expenses.map((expense) => (
          <div key={expense.id} className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    categoryColors[expense.category] ?? "bg-gray-100"
                  }`}
                >
                  {expense.category}
                </span>
                {expense.building && (
                  <span className="text-xs text-muted-foreground">{expense.building.name}</span>
                )}
              </div>
              <div className="mt-1 text-sm">{expense.description}</div>
              <div className="text-xs text-muted-foreground">{expense.incurred_on}</div>
            </div>
            <div className="font-semibold">KES {expense.amount.toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
