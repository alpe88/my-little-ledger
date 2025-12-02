import { useState, useEffect } from "react";
import { ruleService } from "../services/rules";
import type { TransactionRule } from "../types/rule";

export function useRules() {
  const [rules, setRules] = useState<TransactionRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadRules();
  }, []);

  async function loadRules() {
    try {
      setLoading(true);
      const data = await ruleService.getAll();
      setRules(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load rules");
    } finally {
      setLoading(false);
    }
  }

  async function createRule(
    rule: Omit<
      TransactionRule,
      "id" | "created_at" | "category_name" | "source_name"
    >
  ): Promise<TransactionRule> {
    try {
      const newRule = await ruleService.create(rule);
      await loadRules(); // Reload to get category/source names
      return newRule;
    } catch (err: any) {
      setError(err.message || "Failed to create rule");
      throw err;
    }
  }

  async function updateRule(
    id: string,
    updates: Partial<TransactionRule>
  ): Promise<TransactionRule> {
    try {
      const updated = await ruleService.update(id, updates);
      await loadRules();
      return updated;
    } catch (err: any) {
      setError(err.message || "Failed to update rule");
      throw err;
    }
  }

  async function deleteRule(id: string): Promise<void> {
    try {
      await ruleService.delete(id);
      setRules((prev) => prev.filter((r) => r.id !== id));
    } catch (err: any) {
      setError(err.message || "Failed to delete rule");
      throw err;
    }
  }

  async function applyRules(
    sourceId?: string
  ): Promise<{ categorized: number; total: number }> {
    try {
      return await ruleService.applyRules(sourceId);
    } catch (err: any) {
      setError(err.message || "Failed to apply rules");
      throw err;
    }
  }

  return {
    rules,
    loading,
    error,
    refresh: loadRules,
    createRule,
    updateRule,
    deleteRule,
    applyRules,
  };
}


