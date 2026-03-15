import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useCreditHealth } from "../hooks/use-credit-health";

export const Route = createFileRoute("/credit-health")({
  component: CreditHealthPage,
});

function CreditHealthPage() {
  // Default to current month
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [startDate] = useState(firstDay.toISOString().split("T")[0]);
  const [endDate] = useState(lastDay.toISOString().split("T")[0]);

  const { health, summary, loading, error } = useCreditHealth(startDate, endDate);

  if (loading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading credit health...</div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
    );
  }

  const getHealthStatus = (paidInFull: boolean, netChange: number) => {
    if (paidInFull) {
      return { color: "emerald", icon: "✅", label: "Paid in Full" };
    }
    if (netChange > 0) {
      return {
        color: "red",
        icon: "📈",
        label: "Accumulating Debt",
      };
    }
    return { color: "amber", icon: "⚠️", label: "Partial Payment" };
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Credit Card Health</h2>
        <p className="mt-1 text-muted-foreground">Track payments vs charges for the current month</p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <StatCard label="Total Charges" value={`$${summary.total_charges.toFixed(2)}`} valueClass="text-red-600" />
          <StatCard label="Total Payments" value={`$${summary.total_payments.toFixed(2)}`} valueClass="text-emerald-600" />
          <StatCard
            label="Net Debt Change"
            value={`${summary.net_debt > 0 ? "+" : ""}$${summary.net_debt.toFixed(2)}`}
            valueClass={summary.net_debt > 0 ? "text-red-600" : "text-emerald-600"}
          />
          <StatCard label="Interest & Fees" value={`$${summary.total_interest.toFixed(2)}`} valueClass="text-red-600" />
        </div>
      )}

      {summary && summary.carrying_balance && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <p className="font-bold">⚠️ You&apos;re carrying a balance this month</p>
          <p>
            You've paid ${summary.total_payments.toFixed(2)} of $
            {summary.total_charges.toFixed(2)} charged (
            {summary.payment_rate}%). Outstanding: $
            {summary.net_debt.toFixed(2)}
          </p>
          {summary.total_interest > 0 && (
            <p className="mt-1">
              Cost of carrying balance: ${summary.total_interest.toFixed(2)} in
              interest this month
            </p>
          )}
        </div>
      )}

      {summary && !summary.carrying_balance && summary.total_charges > 0 && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <p className="font-bold">
            🎉 All cards paid in full this month!
          </p>
          <p>
            Great job! You paid off ${summary.total_charges.toFixed(2)} in charges.
          </p>
        </div>
      )}

      <section className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-semibold">Per-Card Breakdown</h3>

          {health.length === 0 ? (
            <div className="py-4 text-center text-muted-foreground">
                No card activity for this month
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Card</th>
                    <th className="px-3 py-2 text-right">Charges</th>
                    <th className="px-3 py-2 text-right">Payments</th>
                    <th className="px-3 py-2 text-right">Interest</th>
                    <th className="px-3 py-2 text-right">Net Change</th>
                    <th className="px-3 py-2">Payment Rate</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {health.map((card) => {
                    const status = getHealthStatus(card.paid_in_full, card.net_change);
                    return (
                      <tr key={card.source} className="border-t border-border">
                        <td className="px-3 py-2">
                          <p className="font-medium">
                            {card.source_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {card.charge_count} charges, {card.payment_count} payments
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-red-600">${card.total_charges.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-medium text-emerald-600">${card.total_payments.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">
                          {card.total_interest > 0 ? (
                            <span className="text-red-600">${card.total_interest.toFixed(2)}</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-bold ${
                            card.net_change > 0 ? "text-red-600" : "text-emerald-600"
                          }`}
                        >
                            {card.net_change > 0 ? "+" : ""}$
                            {card.net_change.toFixed(2)}
                        </td>
                        <td className="px-3 py-2">
                          <div className="min-w-28">
                            <p className="mb-1 text-xs">{card.payment_rate}%</p>
                            <div className="h-2 w-full rounded-full bg-muted">
                              <div
                                className={`h-2 rounded-full ${
                                  parseFloat(card.payment_rate) >= 100
                                    ? "bg-emerald-500"
                                    : parseFloat(card.payment_rate) >= 50
                                      ? "bg-amber-500"
                                      : "bg-red-500"
                                }`}
                                style={{ width: `${Math.min(parseFloat(card.payment_rate), 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex rounded-full border px-2 py-1 text-xs ${
                              status.color === "emerald"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : status.color === "red"
                                  ? "border-red-200 bg-red-50 text-red-700"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}
                          >
                            {status.icon} {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </section>

      <section className="rounded-lg border border-blue-200 bg-blue-50 p-4">
        <h3 className="font-semibold text-blue-900">💡 Tips</h3>
        <ul className="ml-5 mt-2 space-y-1 text-sm text-blue-900">
            <li>
              Pay in full each month to avoid interest charges
            </li>
            <li>
              Set up auto-pay for at least the minimum payment
            </li>
            <li>
              Track "Interest &amp; Fees" - that&apos;s money you&apos;re losing to debt
            </li>
            <li>
              Use transaction rules to auto-categorize payments: "PAYMENT THANK YOU" → Credit Card
              Payment
            </li>
          </ul>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${valueClass || ""}`}>{value}</p>
    </div>
  );
}



