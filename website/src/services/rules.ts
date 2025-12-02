import { api } from "./api";
import type { TransactionRule, RuleSuggestion } from "../types/rule";

export const ruleService = {
  getAll: async (): Promise<TransactionRule[]> => {
    return api.get<TransactionRule[]>("/rules");
  },

  create: async (
    rule: Omit<
      TransactionRule,
      "id" | "created_at" | "category_name" | "source_name"
    >
  ): Promise<TransactionRule> => {
    return api.post<TransactionRule>("/rules", rule);
  },

  update: async (
    id: string,
    updates: Partial<TransactionRule>
  ): Promise<TransactionRule> => {
    return api.put<TransactionRule>(`/rules/${id}`, updates);
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/rules/${id}`);
  },

  applyRules: async (
    sourceId?: string
  ): Promise<{ categorized: number; total: number }> => {
    return api.post<{ categorized: number; total: number }>("/rules/apply", {
      source_id: sourceId,
    });
  },

  getSuggestion: async (
    description: string,
    sourceId?: string
  ): Promise<RuleSuggestion> => {
    return api.post<RuleSuggestion>("/rules/suggest", {
      description,
      source_id: sourceId,
    });
  },
};


