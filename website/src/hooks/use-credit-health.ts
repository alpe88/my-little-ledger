import { useState, useEffect } from "react";
import { creditHealthService } from "../services/credit-health";
import type { CreditHealth, CreditHealthSummary } from "../types/credit-health";

export function useCreditHealth(startDate?: string, endDate?: string) {
  const [health, setHealth] = useState<CreditHealth[]>([]);
  const [summary, setSummary] = useState<CreditHealthSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadHealth();
  }, [startDate, endDate]);

  async function loadHealth() {
    try {
      setLoading(true);
      const [healthData, summaryData] = await Promise.all([
        creditHealthService.getHealth(startDate, endDate),
        creditHealthService.getSummary(startDate, endDate),
      ]);
      setHealth(healthData);
      setSummary(summaryData);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load credit health");
    } finally {
      setLoading(false);
    }
  }

  return {
    health,
    summary,
    loading,
    error,
    refresh: loadHealth,
  };
}


