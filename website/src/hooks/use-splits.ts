import { useState, useCallback } from "react";
import {
  getSplitsForTransaction,
  createSplits,
  deleteSplits,
} from "../services/splits";
import type { TransactionSplit, CreateSplitsRequest } from "../types/split";

export function useSplits() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSplits = useCallback(
    async (transactionId: string): Promise<TransactionSplit[]> => {
      setLoading(true);
      setError(null);
      try {
        const splits = await getSplitsForTransaction(transactionId);
        return splits;
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Unknown error");
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const saveSplits = useCallback(
    async (
      transactionId: string,
      request: CreateSplitsRequest
    ): Promise<TransactionSplit[]> => {
      setLoading(true);
      setError(null);
      try {
        const splits = await createSplits(transactionId, request);
        return splits;
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Unknown error");
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const removeSplits = useCallback(
    async (transactionId: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        await deleteSplits(transactionId);
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Unknown error");
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    loading,
    error,
    fetchSplits,
    saveSplits,
    removeSplits,
  };
}

