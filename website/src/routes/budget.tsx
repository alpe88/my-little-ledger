import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { getErrorMessage } from "../lib/errors";
import { useCategories } from "../hooks/use-categories";
import { CategoryTreeItem } from "../components/category-tree-item";
import { AddSubcategoryDialog } from "../components/add-subcategory-dialog";
import { BudgetWizard } from "../components/budget-wizard";
import type { BudgetCategory } from "../types/budget";

export const Route = createFileRoute("/budget")({
  component: BudgetAllocation,
});

function BudgetAllocation() {
  const {
    categories,
    flatCategories,
    loading,
    error,
    updateCategory,
    createCategory,
    deleteCategory,
  } = useCategories(true); // Get hierarchical structure

  const [newCategory, setNewCategory] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [subcategoryDialogOpen, setSubcategoryDialogOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState<BudgetCategory | null>(
    null
  );

  // Check if budget is empty and show wizard
  useEffect(() => {
    if (!loading && flatCategories.length === 10) {
      // Only default categories, no custom ones
      const hasAllocations = flatCategories.some(
        (cat) => cat.allocated_amount > 0
      );
      if (!hasAllocations) {
        // Show wizard on first visit
        setWizardOpen(true);
      }
    }
  }, [loading, flatCategories]);

  // Calculate total (only parent budgets in Budget + Tags model)
  const totalAllocated = categories.reduce(
    (sum, cat) => sum + (cat.allocated_amount || 0),
    0
  );

  async function handleUpdateAmount(id: string, amount: number) {
    try {
      await updateCategory(id, { allocated_amount: amount });
    } catch (err) {
      console.error("Failed to update category:", err);
    }
  }

  async function handleAddParentCategory() {
    if (newCategory) {
      const id = newCategory.toLowerCase().replace(/\s+/g, "-");
      try {
        await createCategory({
          id,
          name: newCategory,
          allocated_amount: parseFloat(newAmount) || 0,
          color: "#" + Math.floor(Math.random() * 16777215).toString(16),
          parent_id: null, // Top-level category
        });
        setNewCategory("");
        setNewAmount("");
      } catch (err) {
        console.error("Failed to create category:", err);
      }
    }
  }

  async function handleDeleteCategory(id: string) {
    if (confirm("Delete this category? This action cannot be undone.")) {
      try {
        await deleteCategory(id);
      } catch (err) {
        console.error("Failed to delete category:", err);
      }
    }
  }

  function handleOpenSubcategoryDialog(parentId: string) {
    const parent = findCategoryById(categories, parentId);
    if (parent) {
      setSelectedParent(parent);
      setSubcategoryDialogOpen(true);
    }
  }

  async function handleCreateSubcategory(
    name: string,
    parentId: string
  ) {
    const id = `${parentId}-${name.toLowerCase().replace(/\s+/g, "-")}`;
    try {
      await createCategory({
        id,
        name,
        allocated_amount: 0, // Tags have no budget
        parent_id: parentId,
      });
    } catch (err) {
      console.error("Failed to create tag:", err);
      throw err;
    }
  }

  async function handleWizardComplete(budgetData: Record<string, number>) {
    try {
      // Budget + Tags model: Set budgets on parent categories
      for (const [categoryId, amount] of Object.entries(budgetData)) {
        try {
          await updateCategory(categoryId, { allocated_amount: amount });
        } catch (err) {
          console.error(`Failed to set budget for ${categoryId}:`, getErrorMessage(err, "Unknown error"));
          throw err;
        }
      }
    } catch (err) {
      console.error("Failed to create budget from wizard:", err);
      throw err;
    }
  }

  // Helper to find category by ID in tree
  function findCategoryById(
    cats: BudgetCategory[],
    id: string
  ): BudgetCategory | null {
    for (const cat of cats) {
      if (cat.id === id) return cat;
      if (cat.subcategories) {
        const found = findCategoryById(cat.subcategories, id);
        if (found) return found;
      }
    }
    return null;
  }

  if (loading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading categories...</div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        Failed to load categories: {error.message}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Budget Allocation</h2>
        <p className="mt-1 text-muted-foreground">
          Set spending limits for each category and subcategory
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h3 className="text-lg font-semibold">Total Monthly Budget</h3>
            <p className="mt-1 text-4xl font-bold text-primary">${totalAllocated.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">{categories.length} parent categories</p>
          </div>
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="rounded-md border border-border px-3 py-2 text-sm"
          >
            ✨ Build Budget Wizard
          </button>
        </div>

        {totalAllocated === 0 && (
          <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
            <strong>New to budgeting?</strong> Use the <strong>Build Budget Wizard</strong> to
            answer simple questions about your expenses. We&apos;ll create a detailed budget for
            you.
          </div>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-5">
        <h3 className="text-lg font-semibold">Budget Categories</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Set your monthly budget for each category. Click <strong>Add Tag</strong> to add tags
          for tracking spending breakdown.
        </p>

        <div className="mt-3 space-y-2">
            {categories.map((category) => (
              <CategoryTreeItem
                key={category.id}
                category={category}
                level={0}
                onUpdate={handleUpdateAmount}
                onDelete={handleDeleteCategory}
                onAddSubcategory={handleOpenSubcategoryDialog}
              />
            ))}
          </div>

        <div className="mt-4 rounded-lg bg-muted/50 p-3">
          <h4 className="text-sm font-semibold">Add New Budget Category</h4>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Category Name (e.g., Housing, Utilities)"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="flex items-center rounded-md border border-border bg-background px-2 sm:w-44">
              <span className="text-sm text-muted-foreground">$</span>
              <input
                type="number"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="Monthly Budget"
                className="w-full bg-transparent px-2 py-2 text-sm outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleAddParentCategory}
              disabled={!newCategory}
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              + Add
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Monthly budget is optional.</p>
        </div>
      </section>

      <AddSubcategoryDialog
        open={subcategoryDialogOpen}
        parentCategory={selectedParent}
        onClose={() => setSubcategoryDialogOpen(false)}
        onCreate={handleCreateSubcategory}
      />

      <BudgetWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onComplete={handleWizardComplete}
        existingCategories={categories}
      />
    </div>
  );
}
