import { api } from "./api";
import type { BudgetCategory } from "../types/budget";

export const categoryService = {
  // Get all categories (hierarchical by default, flat if requested)
  getAll: async (flat: boolean = false): Promise<BudgetCategory[]> => {
    const query = flat ? "?flat=true" : "";
    return api.get<BudgetCategory[]>(`/categories${query}`);
  },

  // Get flat list of all categories
  getAllFlat: async (): Promise<BudgetCategory[]> => {
    return api.get<BudgetCategory[]>("/categories?flat=true");
  },

  // Create category (with optional parent_id for subcategories)
  create: async (
    category: Omit<BudgetCategory, "id"> & {
      id?: string;
      parent_id?: string | null;
    }
  ): Promise<BudgetCategory> => {
    return api.post<BudgetCategory>("/categories", category);
  },

  // Update category
  update: async (
    id: string,
    updates: Partial<BudgetCategory>
  ): Promise<BudgetCategory> => {
    return api.put<BudgetCategory>(`/categories/${id}`, updates);
  },

  // Delete category
  delete: async (id: string): Promise<void> => {
    await api.delete(`/categories/${id}`);
  },
};
