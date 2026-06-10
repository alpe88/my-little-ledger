import { useState, useEffect } from "react";
import { getErrorMessage } from "../lib/errors";
import type { Transaction } from "../types/budget";
import type { BudgetCategory } from "../types/budget";
import type { CreateSplitRequest } from "../types/split";

interface SplitTransactionDialogProps {
  open: boolean;
  transaction: Transaction | null;
  categories: BudgetCategory[];
  onClose: () => void;
  onSave: (splits: CreateSplitRequest[]) => Promise<void>;
}

interface SplitEntry {
  id: string; // Temporary local ID
  category_id: string;
  amount: string; // String for input control
  notes: string;
}

export function SplitTransactionDialog({
  open,
  transaction,
  categories,
  onClose,
  onSave,
}: SplitTransactionDialogProps) {
  const [splits, setSplits] = useState<SplitEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize with one empty split
  useEffect(() => {
    if (open && transaction) {
      setSplits([
        {
          id: crypto.randomUUID(),
          category_id: "",
          amount: "",
          notes: "",
        },
      ]);
      setError(null);
    }
  }, [open, transaction]);

  const transactionAmount = transaction?.amount || 0;
  const splitTotal = splits.reduce(
    (sum, s) => sum + (parseFloat(s.amount) || 0),
    0
  );
  const remaining = transactionAmount - splitTotal;
  const isValid = Math.abs(remaining) < 0.01; // Allow 1 cent rounding error

  function handleAddSplit() {
    setSplits([
      ...splits,
      {
        id: crypto.randomUUID(),
        category_id: "",
        amount: remaining.toFixed(2),
        notes: "",
      },
    ]);
  }

  function handleRemoveSplit(id: string) {
    if (splits.length === 1) return; // Keep at least one
    setSplits(splits.filter((s) => s.id !== id));
  }

  function handleUpdateSplit(
    id: string,
    field: keyof SplitEntry,
    value: string
  ) {
    setSplits(
      splits.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  }

  async function handleSave() {
    if (!isValid) {
      setError(
        `Split total ($${splitTotal.toFixed(2)}) must equal transaction amount ($${transactionAmount.toFixed(2)})`
      );
      return;
    }

    const hasEmptyCategory = splits.some((s) => !s.category_id);
    if (hasEmptyCategory) {
      setError("All splits must have a category selected");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const splitRequests: CreateSplitRequest[] = splits.map((s) => ({
        category_id: s.category_id,
        amount: parseFloat(s.amount) || 0,
        notes: s.notes || undefined,
      }));

      await onSave(splitRequests);
      handleClose();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save splits"));
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setSplits([]);
    setError(null);
    onClose();
  }

  if (!transaction) return null;

  // Get flat list of categories (parent + children)
  const flatCategories: BudgetCategory[] = [];
  categories.forEach((cat) => {
    flatCategories.push(cat);
    if (cat.subcategories) {
      cat.subcategories.forEach((sub) => flatCategories.push(sub));
    }
  });

  return (
    open ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
        <div className="w-full max-w-5xl rounded-lg border border-border bg-background shadow-lg">
          <div className="border-b border-border p-4">
            <h3 className="text-lg font-semibold">Split Transaction</h3>
            <p className="text-sm text-muted-foreground">{transaction.description}</p>
          </div>

          <div className="space-y-3 p-4">
            <div className="rounded-lg bg-muted/60 p-3 text-sm">
              <div className="flex justify-between py-1">
                <span>Transaction Amount:</span>
                <span className="font-medium">${Math.abs(transactionAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Split Total:</span>
                <span className={`font-medium ${isValid ? "text-emerald-600" : "text-amber-600"}`}>
                  ${Math.abs(splitTotal).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Remaining:</span>
                <span
                  className={`font-bold ${
                    Math.abs(remaining) < 0.01 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  ${Math.abs(remaining).toFixed(2)}
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-2">
          {splits.map((split, index) => (
            <div
              key={split.id}
              className="grid grid-cols-1 gap-2 rounded-md border border-border p-3 lg:grid-cols-[50px_1fr_140px_1fr_50px]"
            >
              <span className="pt-2 text-sm">#{index + 1}</span>

              <select
                value={split.category_id}
                onChange={(e) => handleUpdateSplit(split.id, "category_id", e.target.value)}
                className="rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="">Category</option>
                {flatCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.parent_id ? "→ " : ""}
                    {cat.name}
                    {cat.parent_id ? " (Tag)" : ""}
                  </option>
                ))}
              </select>

              <div className="flex items-center rounded-md border border-border px-2">
                <span className="text-sm text-muted-foreground">$</span>
                <input
                  type="number"
                  value={split.amount}
                  onChange={(e) => handleUpdateSplit(split.id, "amount", e.target.value)}
                  className="w-full bg-transparent px-2 py-2 text-sm outline-none"
                />
              </div>

              <input
                placeholder="Notes (optional)"
                value={split.notes}
                onChange={(e) => handleUpdateSplit(split.id, "notes", e.target.value)}
                className="rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => handleRemoveSplit(split.id)}
                disabled={splits.length === 1}
                className="rounded-md border border-red-300 px-2 py-2 text-sm text-red-600 disabled:opacity-60"
              >
                ×
              </button>
            </div>
          ))}
            </div>

            <button
              type="button"
              onClick={handleAddSplit}
              className="rounded-md border border-border px-3 py-2 text-sm"
            >
              + Add Split
            </button>
          </div>

          <div className="flex justify-end gap-2 border-t border-border p-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-md border border-border px-3 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isValid || submitting}
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save Splits"}
            </button>
          </div>
        </div>
      </div>
    ) : null
  );
}


