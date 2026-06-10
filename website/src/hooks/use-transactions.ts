import { useState, useEffect } from "react";
import { transactionService } from "../services/transactions";
import type { Transaction } from "../types/budget";

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  async function loadTransactions() {
    try {
      setLoading(true);
      setError(null);
      const data = await transactionService.getAll();
      setTransactions(data);
    } catch (err) {
      setError(err as Error);
      console.error("Failed to load transactions:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  async function createTransaction(transaction: Omit<Transaction, "id">) {
    try {
      const newTransaction = await transactionService.create(transaction);
      setTransactions((prev) => [newTransaction, ...prev]);
      return newTransaction;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function updateTransaction(id: string, updates: Partial<Transaction>) {
    try {
      const updated = await transactionService.update(id, updates);
      setTransactions((prev) =>
        prev.map((txn) => (txn.id === id ? updated : txn))
      );
      return updated;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function deleteTransaction(id: string) {
    try {
      await transactionService.delete(id);
      setTransactions((prev) => prev.filter((txn) => txn.id !== id));
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function deleteAllTransactions() {
    try {
      const result = await transactionService.deleteAll();
      setTransactions([]);
      return result;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function importCSV(csvText: string, sourceId: string) {
    try {
      const result = await transactionService.importCSV(csvText, sourceId);
      await loadTransactions(); // Reload all transactions
      return result;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  return {
    transactions,
    loading,
    error,
    refresh: loadTransactions,
    refetch: loadTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    deleteAllTransactions,
    importCSV,
  };
}
