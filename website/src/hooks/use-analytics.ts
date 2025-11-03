import { useState, useEffect } from "react";
import { analyticsService } from "../services/analytics";
import type { CategorySpending, CashFlowSummary } from "../types/budget";

interface MonthlyTrend {
  month: string;
  income: number;
  expenses: number;
}

export function useAnalytics() {
  const [categorySpending, setCategorySpending] = useState<CategorySpending[]>(
    []
  );
  const [cashFlow, setCashFlow] = useState<CashFlowSummary | null>(null);
  const [monthlyTrends, setMonthlyTrends] = useState<MonthlyTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  async function loadAnalytics() {
    try {
      setLoading(true);
      setError(null);

      const [categoryData, flowData, trendsData] = await Promise.all([
        analyticsService.getByCategory(),
        analyticsService.getCashFlow(),
        analyticsService.getMonthlyTrends(),
      ]);

      setCategorySpending(categoryData);
      setCashFlow(flowData);
      setMonthlyTrends(trendsData);
    } catch (err) {
      setError(err as Error);
      console.error("Failed to load analytics:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  return {
    categorySpending,
    cashFlow,
    monthlyTrends,
    loading,
    error,
    refresh: loadAnalytics,
  };
}
