import { useCallback, useState, useEffect } from "react";
import { getErrorMessage } from "../lib/errors";
import { creditHealthService } from "../services/credit-health";
import type { CreditHealth, CreditHealthSummary } from "../types/credit-health";

export function useCreditHealth(startDate?: string, endDate?: string) {
  const [health, setHealth] = useState<CreditHealth[]>([]);
  const [summary, setSummary] = useState<CreditHealthSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    try {
      setLoading(true);
      const [healthData, summaryData] = await Promise.all([
        creditHealthService.getHealth(startDate, endDate),
        creditHealthService.getSummary(startDate, endDate),
      ]);
      setHealth(healthData);
      setSummary(summaryData);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load credit health"));
    } finally {
      setLoading(false);
    }
  }, [endDate, startDate]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  return {
    health,
    summary,
    loading,
    error,
    refresh: loadHealth,
  };
}


