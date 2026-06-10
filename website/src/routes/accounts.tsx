import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { getErrorMessage } from "../lib/errors";
import { sourceService } from "../services/sources";
import { useSources } from "../hooks/use-sources";
import type { SourceBalance, NetWorth } from "../types/source";

export const Route = createFileRoute("/accounts")({
  component: AccountsPage,
});

function AccountsPage() {
  const { updateSource } = useSources();
  const [balances, setBalances] = useState<SourceBalance[]>([]);
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SourceBalance | null>(null);
  const [startingBalance, setStartingBalance] = useState("");
  const [startingBalanceDate, setStartingBalanceDate] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [balancesData, netWorthData] = await Promise.all([
        sourceService.getBalances(),
        sourceService.getNetWorth(),
      ]);
      setBalances(balancesData);
      setNetWorth(netWorthData);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load account data"));
    } finally {
      setLoading(false);
    }
  }

  function handleOpenEdit(account: SourceBalance) {
    setEditingAccount(account);
    setStartingBalance(account.starting_balance?.toString() || "0");
    setStartingBalanceDate(account.starting_balance_date || "");
    setEditDialogOpen(true);
  }

  async function handleSaveBalance() {
    if (!editingAccount) return;

    try {
      await updateSource(editingAccount.id, {
        starting_balance: parseFloat(startingBalance) || 0,
        starting_balance_date: startingBalanceDate || null,
      });
      setEditDialogOpen(false);
      loadData(); // Refresh data
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update balance"));
    }
  }

  if (loading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading account data...</div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Accounts &amp; Balances</h2>
        <p className="mt-1 text-muted-foreground">Track your account balances and net worth</p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {netWorth && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <StatCard label="Total Assets" value={`$${netWorth.total_assets.toFixed(2)}`} valueClass="text-emerald-600" />
          <StatCard label="Total Liabilities" value={`$${netWorth.total_liabilities.toFixed(2)}`} valueClass="text-red-600" />
          <StatCard label="Net Worth" value={`$${netWorth.net_worth.toFixed(2)}`} valueClass="text-primary" />
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <div className="border-b border-border p-4 font-semibold">Account Balances</div>
        <table className="min-w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Account</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2 text-right">Starting Balance</th>
              <th className="px-3 py-2 text-right">Transaction Changes</th>
              <th className="px-3 py-2 text-right">Current Balance</th>
              <th className="px-3 py-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
                {balances.map((account) => (
                  <tr key={account.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <div className="font-medium">{account.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {account.type.replace("_", " ")}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-full border px-2 py-1 text-xs ${
                          account.account_type === "asset"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        {account.account_type === "asset" ? "Asset" : "Liability"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      ${(account.starting_balance || 0).toFixed(2)}
                      {account.starting_balance_date && (
                        <div className="text-xs text-muted-foreground">
                          as of {account.starting_balance_date}
                        </div>
                      )}
                    </td>
                    <td
                      className={`px-3 py-2 text-right ${
                        account.transaction_total >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                        {account.transaction_total >= 0 ? "+" : ""}$
                        {account.transaction_total.toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right text-base font-bold">
                        ${account.current_balance.toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(account)}
                        title="Edit starting balance"
                        className="rounded-md border border-border px-2 py-1 text-xs"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {editDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">Edit Starting Balance</h3>
          {editingAccount && (
              <div className="space-y-3 pt-4">
                <p className="text-sm font-semibold">{editingAccount.name}</p>

                <div>
                  <label className="text-sm font-medium">Starting Balance</label>
                  <input
                    type="number"
                    value={startingBalance}
                    onChange={(e) => setStartingBalance(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your account balance before importing transactions
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium">Starting Balance Date</label>
                  <input
                    type="date"
                    value={startingBalanceDate}
                    onChange={(e) => setStartingBalanceDate(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Transactions before this date won&apos;t affect the balance
                  </p>
                </div>
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditDialogOpen(false)}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBalance}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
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
