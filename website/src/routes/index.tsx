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
      icon: "01",
      path: "/budget",
      color: "text-cyan-300",
    },
    {
      title: "Import Transactions",
      description: "Upload CSV files from your bank accounts",
      icon: "02",
      path: "/import",
      color: "text-emerald-300",
    },
    {
      title: "View Transactions",
      description: loading
        ? "Loading..."
        : `${transactions.length} transactions · Review & categorize`,
      icon: "03",
      path: "/transactions",
      color: "text-amber-300",
    },
    {
      title: "Spending Trends",
      description: loading
        ? "Loading..."
        : `$${totalSpent.toFixed(2)} spent of $${totalAllocated.toFixed(2)}`,
      icon: "04",
      path: "/trends",
      color: "text-fuchsia-300",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="overflow-hidden rounded-3xl border border-cyan-300/10 bg-slate-950 p-6 text-slate-100 shadow-2xl shadow-cyan-950/20 md:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-cyan-300">
          // Dashboard
        </p>
        <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="text-4xl font-black tracking-tight md:text-6xl">
              Every dollar. <span className="text-cyan-300">Accounted for.</span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Import, categorize, and budget from an IndexedDB ledger that runs fully in your browser.
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 font-mono text-xs uppercase tracking-[0.25em] text-cyan-200">
            Local-first
          </div>
        </div>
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
                className="group h-full rounded-2xl border border-border bg-card p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-300/40 hover:shadow-lg hover:shadow-cyan-950/10"
              >
                <div className={`mb-4 font-mono text-xs uppercase tracking-[0.35em] ${feature.color}`}>
                  {feature.icon}
                </div>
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
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${valueClassName}`}>{value}</p>
    </div>
  );
}
