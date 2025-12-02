import { api } from "./api";
import type { CategorySpending, CashFlowSummary } from "../types/budget";

interface MonthlyTrend {
  month: string;
  income: number;
  expenses: number;
}

export const analyticsService = {
  // Get spending by category
  getByCategory: async (month?: string): Promise<CategorySpending[]> => {
    const query = month ? `?month=${month}` : "";
    return api.get<CategorySpending[]>(`/analytics/by-category${query}`);
  },

  // Get cash flow summary
  getCashFlow: async (filters?: {
    start?: string;
    end?: string;
  }): Promise<CashFlowSummary> => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }
    const query = params.toString() ? `?${params.toString()}` : "";
    return api.get<CashFlowSummary>(`/analytics/cash-flow${query}`);
  },

  // Get monthly trends
  getMonthlyTrends: async (): Promise<MonthlyTrend[]> => {
    return api.get<MonthlyTrend[]>("/analytics/monthly-trends");
  },
};


