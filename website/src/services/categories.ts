import { byNameAscending, createId, db, ensureLocalDbReady, nowIso } from "../lib/local-db";
import type { BudgetCategory } from "../types/budget";
import { buildCategoryHierarchy } from "../types/budget";

export const categoryService = {
  // Get all categories (hierarchical by default, flat if requested)
  getAll: async (flat: boolean = false): Promise<BudgetCategory[]> => {
    await ensureLocalDbReady();
    const categories = await db.categories.toArray();
    const sortedCategories = categories.sort(byNameAscending);
    return flat ? sortedCategories : buildCategoryHierarchy(sortedCategories);
  },

  // Get flat list of all categories
  getAllFlat: async (): Promise<BudgetCategory[]> => {
    await ensureLocalDbReady();
    return (await db.categories.toArray()).sort(byNameAscending);
  },

  // Create category (with optional parent_id for subcategories)
  create: async (
    category: Omit<BudgetCategory, "id"> & {
      id?: string;
      parent_id?: string | null;
    }
  ): Promise<BudgetCategory> => {
    await ensureLocalDbReady();

    if (category.parent_id) {
      const parent = await db.categories.get(category.parent_id);
      if (!parent) throw new Error("Parent category not found");
    }

    const id = category.id || createSlug(category.name) || createId();
    const newCategory = {
      ...category,
      id,
      allocated_amount: category.allocated_amount || 0,
      color: category.color || "#757575",
      parent_id: category.parent_id || null,
      created_at: nowIso(),
    };

    await db.categories.add(newCategory);
    return newCategory;
  },

  // Update category
  update: async (
    id: string,
    updates: Partial<BudgetCategory>
  ): Promise<BudgetCategory> => {
    await ensureLocalDbReady();
    const existing = await db.categories.get(id);
    if (!existing) throw new Error("Category not found");

    if (updates.parent_id) {
      if (updates.parent_id === id) {
        throw new Error("Category cannot be its own parent");
      }

      const parent = await db.categories.get(updates.parent_id);
      if (!parent) throw new Error("Parent category not found");
    }

    const updated = {
      ...existing,
      ...updates,
      parent_id: "parent_id" in updates ? updates.parent_id ?? null : existing.parent_id,
    };

    await db.categories.put(updated);
    return updated;
  },

  // Delete category
  delete: async (id: string): Promise<void> => {
    await ensureLocalDbReady();
    const existing = await db.categories.get(id);
    if (!existing) throw new Error("Category not found");

    await db.transaction("rw", db.categories, db.transactions, db.transactionRules, db.transactionSplits, async () => {
      const children = await db.categories.where("parent_id").equals(id).toArray();
      const categoryIds = [id, ...children.map((category) => category.id)];

      await db.categories.bulkDelete(categoryIds);
      await db.transactions
        .where("category_id")
        .anyOf(categoryIds)
        .modify({ category_id: null });
      await db.transactionRules
        .where("category_id")
        .anyOf(categoryIds)
        .delete();
      await db.transactionSplits
        .where("category_id")
        .anyOf(categoryIds)
        .delete();
    });
  },
};

function createSlug(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
