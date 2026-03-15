import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAnalytics } from "../hooks/use-analytics";
import { useTransactions } from "../hooks/use-transactions";
import { useState, useEffect } from "react";
import { sourceService } from "../services/sources";
import type { NetWorth } from "../types/source";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const { cashFlow, categorySpending, loading: analyticsLoading } = useAnalytics();
  const { transactions, loading: txnLoading } = useTransactions();
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);

  useEffect(() => {
    sourceService.getNetWorth()
      .then(setNetWorth)
      .catch(console.error);
  }, []);

  const loading = analyticsLoading || txnLoading;

  const totalAllocated = categorySpending.reduce((sum, cat) => sum + cat.allocated, 0);
  const totalSpent = categorySpending.reduce((sum, cat) => sum + cat.spent, 0);

  const features = [
    {
      title: "Budget Allocation",
      description: loading
        ? "Loading..."
        : `${categorySpending.length} categories · $${totalAllocated.toFixed(2)} allocated`,
      icon: "💰",
      path: "/budget",
      color: "text-blue-600",
    },
    {
      title: "Import Transactions",
      description: "Upload CSV files from your bank accounts",
      icon: "📤",
      path: "/import",
      color: "text-emerald-600",
    },
    {
      title: "View Transactions",
      description: loading
        ? "Loading..."
        : `${transactions.length} transactions · Review & categorize`,
      icon: "🧾",
      path: "/transactions",
      color: "text-amber-600",
    },
    {
      title: "Spending Trends",
      description: loading
        ? "Loading..."
        : `$${totalSpent.toFixed(2)} spent of $${totalAllocated.toFixed(2)}`,
      icon: "📈",
      path: "/trends",
      color: "text-violet-600",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div>
        <h2 className="text-3xl font-bold">My Little Ledger</h2>
        <p className="mt-1 text-muted-foreground">Your personal budgeting assistant</p>
      </div>

      {loading ? (
        <div className="py-8 text-center text-muted-foreground">Loading dashboard data...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Net Worth"
              value={`$${netWorth?.net_worth.toFixed(2) || "0.00"}`}
              valueClassName="text-blue-600"
            />
            <StatCard
              label="Total Income (Month)"
              value={`$${cashFlow?.total_debits.toFixed(2) || "0.00"}`}
              valueClassName="text-emerald-600"
            />
            <StatCard
              label="Total Expenses (Month)"
              value={`$${cashFlow?.total_credits.toFixed(2) || "0.00"}`}
              valueClassName="text-red-600"
            />
            <StatCard
              label="Net Flow"
              value={`$${((cashFlow?.total_debits || 0) - (cashFlow?.total_credits || 0)).toFixed(2)}`}
              valueClassName={
                (cashFlow?.total_debits || 0) - (cashFlow?.total_credits || 0) >= 0
                  ? "text-emerald-600"
                  : "text-red-600"
              }
            />
            <StatCard label="Transactions" value={transactions.length.toString()} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => (
              <button
                key={feature.title}
                type="button"
                onClick={() => navigate({ to: feature.path })}
                className="h-full rounded-lg border border-border bg-card p-5 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
              >
                <div className={`mb-3 text-4xl ${feature.color}`}>{feature.icon}</div>
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  valueClassName = "",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${valueClassName}`}>{value}</p>
    </div>
  );
}
