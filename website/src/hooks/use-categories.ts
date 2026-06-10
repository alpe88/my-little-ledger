import { useCallback, useState, useEffect } from "react";
import { categoryService } from "../services/categories";
import type { BudgetCategory } from "../types/budget";
import { flattenCategories } from "../types/budget";

export function useCategories(hierarchical: boolean = true) {
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [flatCategories, setFlatCategories] = useState<BudgetCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (hierarchical) {
        // Get hierarchical data
        const data = await categoryService.getAll(false);
        setCategories(data);
        // Also create a flat list for dropdowns/lookups
        setFlatCategories(flattenCategories(data));
      } else {
        // Get flat data
        const data = await categoryService.getAllFlat();
        setCategories(data);
        setFlatCategories(data);
      }
    } catch (err) {
      setError(err as Error);
      console.error("Failed to load categories:", err);
    } finally {
      setLoading(false);
    }
  }, [hierarchical]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function createCategory(
    category: Omit<BudgetCategory, "id"> & { id?: string }
  ) {
    try {
      const newCategory = await categoryService.create(category);
      setCategories((prev) => [...prev, newCategory]);
      return newCategory;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function updateCategory(id: string, updates: Partial<BudgetCategory>) {
    try {
      const updated = await categoryService.update(id, updates);
      setCategories((prev) =>
        prev.map((cat) => (cat.id === id ? updated : cat))
      );
      return updated;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function deleteCategory(id: string) {
    try {
      await categoryService.delete(id);
      setCategories((prev) => prev.filter((cat) => cat.id !== id));
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  return {
    categories, // Hierarchical or flat based on param
    flatCategories, // Always flat for dropdowns/lookups
    loading,
    error,
    refresh: loadCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}
