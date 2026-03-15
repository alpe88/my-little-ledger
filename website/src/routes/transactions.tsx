import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTransactions } from "../hooks/use-transactions";
import { useCategories } from "../hooks/use-categories";
import { useSources } from "../hooks/use-sources";
import { useSplits } from "../hooks/use-splits";
import { TransactionTags } from "../components/transaction-tags";
import { SplitTransactionDialog } from "../components/split-transaction-dialog";
import type { Transaction } from "../types/budget";
import type { CreateSplitRequest } from "../types/split";

export const Route = createFileRoute("/transactions")({
  component: TransactionsPage,
});

function TransactionsPage() {
  const { transactions, loading: txnLoading, error: txnError, updateTransaction, refetch } = useTransactions();
  const { flatCategories, categories, loading: catLoading } = useCategories(true);
  const { sources } = useSources();
  const { saveSplits } = useSplits();
  
  const [splitDialogOpen, setSplitDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  // Filter to only show uncategorized transactions
  const uncategorizedTransactions = transactions.filter((t) => !t.category_id);

  const handleCategoryChange = async (transactionId: string, categoryId: string) => {
    try {
      await updateTransaction(transactionId, { 
        category_id: categoryId || null 
      });
    } catch (err) {
      console.error("Failed to update category:", err);
    }
  };

  const handleOpenSplitDialog = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setSplitDialogOpen(true);
  };

  const handleCloseSplitDialog = () => {
    setSplitDialogOpen(false);
    setSelectedTransaction(null);
  };

  const handleSaveSplits = async (splits: CreateSplitRequest[]) => {
    if (!selectedTransaction) return;
    
    try {
      await saveSplits(selectedTransaction.id, { splits });
      await refetch(); // Refresh transactions
    } catch (err) {
      console.error("Failed to save splits:", err);
      throw err;
    }
  };

  const totalDebits = uncategorizedTransactions
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const totalCredits = uncategorizedTransactions
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const netFlow = totalDebits - totalCredits;

  if (txnLoading || catLoading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading transactions...</div>
    );
  }

  if (txnError) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        Failed to load transactions: {txnError.message}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Uncategorized Transactions</h2>
        <p className="mt-1 text-muted-foreground">
          Categorize your imported transactions ({uncategorizedTransactions.length} remaining)
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <StatCard label="Money In (Debits)" value={`+$${totalDebits.toFixed(2)}`} valueClass="text-emerald-600" />
        <StatCard label="Money Out (Credits)" value={`-$${totalCredits.toFixed(2)}`} valueClass="text-red-600" />
        <StatCard
          label="Net Flow"
          value={`${netFlow >= 0 ? "+" : ""}$${netFlow.toFixed(2)}`}
          valueClass={netFlow >= 0 ? "text-emerald-600" : "text-red-600"}
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="min-w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Tags</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Transfer</th>
              <th className="px-3 py-2 text-right">Amount</th>
              <th className="px-3 py-2 text-center">Split</th>
            </tr>
          </thead>
          <tbody>
                {uncategorizedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-8 text-center">
                      <p className="text-lg font-semibold text-muted-foreground">
                        🎉 All transactions categorized!
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        No uncategorized transactions to show
                      </p>
                    </td>
                  </tr>
                ) : (
                  uncategorizedTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-t border-border align-top">
                      <td className="px-3 py-2">{transaction.date}</td>
                      <td className="px-3 py-2">{transaction.description}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex rounded-full border border-border px-2 py-1 text-xs">
                          {sources.find((s) => s.id === transaction.source)?.name ||
                            transaction.source ||
                            "Unknown"}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={transaction.category_id || ""}
                          onChange={(e) => handleCategoryChange(transaction.id, e.target.value)}
                          className="w-full min-w-44 rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                        >
                          <option value="">Uncategorized</option>
                          {flatCategories.map((cat) => (
                            <option
                              key={cat.id}
                              value={cat.id}
                            >
                              {(cat.level || 0) > 0 ? "→ " : ""}
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <TransactionTags transactionId={transaction.id} />
                      </td>
                      <td className="px-3 py-2">
                        {(() => {
                          const source = sources.find((s) => s.id === transaction.source);
                          const isPayment = transaction.type === "debit" && source?.type === "credit_card";
                          const label = transaction.type === "debit" ? (isPayment ? "Payment" : "Income") : "Expense";
                          const style = isPayment
                            ? "border-blue-200 bg-blue-50 text-blue-700"
                            : transaction.type === "debit"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-red-200 bg-red-50 text-red-700";
                          return (
                            <span className={`inline-flex rounded-full border px-2 py-1 text-xs ${style}`}>
                              {label}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-2">
                      {transaction.transfer_linked_transaction_id ? (
                        <span
                          className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800"
                          title="This transaction is linked as a transfer (excluded from balance calculations)"
                        >
                          Linked
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                      </td>
                      <td className="px-3 py-2 text-right">
                      {(() => {
                        const source = sources.find((s) => s.id === transaction.source);
                        const isPayment = transaction.type === "debit" && source?.type === "credit_card";
                        const color = isPayment
                          ? "text-blue-600"
                          : transaction.type === "debit"
                            ? "text-emerald-600"
                            : "text-red-600";

                        return (
                          <span className={`font-bold ${color}`}>
                            {transaction.type === "debit" ? "+" : "-"}$
                            {Math.abs(transaction.amount).toFixed(2)}
                          </span>
                        );
                      })()}
                      </td>
                      <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenSplitDialog(transaction)}
                        className="rounded-md border border-border px-2 py-1 text-xs"
                      >
                        ✂ Split
                      </button>
                      </td>
                    </tr>
                  ))
                )}
          </tbody>
        </table>
      </div>

      <SplitTransactionDialog
        open={splitDialogOpen}
        transaction={selectedTransaction}
        categories={categories}
        onClose={handleCloseSplitDialog}
        onSave={handleSaveSplits}
      />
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

