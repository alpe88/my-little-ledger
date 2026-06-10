import { createFileRoute } from "@tanstack/react-router";
import { useAnalytics } from "../hooks/use-analytics";

export const Route = createFileRoute("/trends")({
  component: TrendsPage,
});

function TrendsPage() {
  const { categorySpending, monthlyTrends, loading, error } = useAnalytics();

  if (loading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading analytics...</div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        Failed to load analytics: {error.message}
      </div>
    );
  }

  const currentMonth = monthlyTrends[0] ?? { month: "No transactions yet", income: 0, expenses: 0 };
  const previousMonth = monthlyTrends[1];

  const expenseChange = previousMonth
    ? ((currentMonth.expenses - previousMonth.expenses) / (previousMonth.expenses || 1)) * 100
    : 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Spending Trends</h2>
        <p className="mt-1 text-muted-foreground">Analyze your spending patterns and budget performance</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="font-semibold">This Month</h3>
          <div className="mt-3">
            <p className="text-sm text-muted-foreground">Income</p>
            <p className="text-3xl font-bold text-emerald-600">${currentMonth.income.toFixed(2)}</p>
          </div>
          <div className="mt-2">
            <p className="text-sm text-muted-foreground">Expenses</p>
            <p className="text-3xl font-bold text-red-600">${currentMonth.expenses.toFixed(2)}</p>
          </div>
          <p className={`mt-2 text-sm ${expenseChange > 0 ? "text-red-600" : "text-emerald-600"}`}>
            {expenseChange > 0 ? "📈" : "📉"} {Math.abs(expenseChange).toFixed(1)}% vs last month
          </p>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="font-semibold">Savings Rate</h3>
          <p className="mt-2 text-3xl font-bold text-primary">
            {currentMonth && currentMonth.income > 0
              ? (((currentMonth.income - currentMonth.expenses) / currentMonth.income) * 100).toFixed(1)
              : 0}
            %
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            You saved $
            {currentMonth ? (currentMonth.income - currentMonth.expenses).toFixed(2) : "0.00"} this month
          </p>
        </section>
      </div>

      <section className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-semibold">Budget vs Actual Spending</h3>
        <div className="mt-3 space-y-3">
            {categorySpending.map((item) => {
              const percentage = item.allocated > 0 ? (item.spent / item.allocated) * 100 : 0;
              const isOverBudget = percentage > 100;

              return (
                <div key={item.category_id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{item.category_name}</span>
                    <span className={isOverBudget ? "text-red-600" : "text-muted-foreground"}>
                      ${item.spent.toFixed(2)} / ${item.allocated.toFixed(2)}
                      {isOverBudget && " (Over budget!)"}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted">
                    <div
                      className={`h-2 rounded-full ${
                        isOverBudget ? "bg-red-500" : percentage > 80 ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{percentage.toFixed(0)}% used</p>
                </div>
              );
            })}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-semibold">Monthly History</h3>
        <div className="mt-2">
            {monthlyTrends.map((month) => (
              <div
                key={month.month}
                className="flex flex-col justify-between gap-2 border-b border-border py-3 last:border-b-0 md:flex-row md:items-center"
              >
                <p>{month.month}</p>
                <div className="flex gap-6 text-sm">
                  <div>
                    <p className="text-muted-foreground">Income</p>
                    <p className="font-medium text-emerald-600">${month.income.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Expenses</p>
                    <p className="font-medium text-red-600">${month.expenses.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Net</p>
                    <p className={`font-medium ${month.income - month.expenses >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      ${(month.income - month.expenses).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}

