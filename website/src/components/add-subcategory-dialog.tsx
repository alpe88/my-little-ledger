import { useState } from "react";
import type { BudgetCategory } from "../types/budget";

interface AddSubcategoryDialogProps {
  open: boolean;
  parentCategory: BudgetCategory | null;
  onClose: () => void;
  onCreate: (name: string, parentId: string) => Promise<void>;
}

export function AddSubcategoryDialog({
  open,
  parentCategory,
  onClose,
  onCreate,
}: AddSubcategoryDialogProps) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !parentCategory) return;

    setSubmitting(true);
    try {
      await onCreate(name, parentCategory.id);
      handleClose();
    } catch (error) {
      console.error("Failed to create tag:", error);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setName("");
    onClose();
  }

  return (
    open ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg"
        >
          <h3 className="text-lg font-semibold">Add Tag to {parentCategory?.name}</h3>
          <div className="mt-4 space-y-2">
            <label className="text-sm font-medium">Tag Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Mortgage, Food, Hotel, etc."
              required
              autoFocus
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Tags help you see what you spent money on within this category
            </p>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-md border border-border px-3 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name || submitting}
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create Tag"}
            </button>
          </div>
        </form>
      </div>
    ) : null
  );
}

