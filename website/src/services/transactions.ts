import { api } from "./api";
import type { Transaction, ColumnMapping, CSVPreview } from "../types/budget";

interface ImportResponse {
  success: boolean;
  count: number;
  message: string;
}

export const transactionService = {
  // Get all transactions (with optional filters)
  getAll: async (filters?: {
    start?: string;
    end?: string;
    category?: string;
    source?: string;
    type?: "debit" | "credit";
  }): Promise<Transaction[]> => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }
    const query = params.toString() ? `?${params.toString()}` : "";
    return api.get<Transaction[]>(`/transactions${query}`);
  },

  // Get single transaction
  getById: async (id: string): Promise<Transaction> => {
    return api.get<Transaction>(`/transactions/${id}`);
  },

  // Create new transaction
  create: async (
    transaction: Omit<Transaction, "id">
  ): Promise<Transaction> => {
    return api.post<Transaction>("/transactions", transaction);
  },

  // Update transaction
  update: async (
    id: string,
    updates: Partial<Transaction>
  ): Promise<Transaction> => {
    return api.put<Transaction>(`/transactions/${id}`, updates);
  },

  // Delete transaction
  delete: async (id: string): Promise<void> => {
    await api.delete(`/transactions/${id}`);
  },

  // Delete ALL transactions
  deleteAll: async (): Promise<{
    success: boolean;
    deleted: number;
    message: string;
  }> => {
    return api.delete<{ success: boolean; deleted: number; message: string }>(
      "/transactions"
    );
  },

  // Import CSV
  importCSV: async (
    csvText: string,
    sourceId: string
  ): Promise<ImportResponse> => {
    return api.post<ImportResponse>("/transactions/import", {
      csvText,
      sourceId,
    });
  },

  // Preview CSV (get headers and sample rows)
  previewCSV: async (csvText: string): Promise<CSVPreview> => {
    return api.post<CSVPreview>("/transactions/preview", { csvText });
  },

  // Get column mapping for a source
  getMapping: async (sourceId: string): Promise<ColumnMapping> => {
    return api.get<ColumnMapping>(`/sources/${sourceId}/mapping`);
  },

  // Save column mapping for a source
  saveMapping: async (
    sourceId: string,
    mapping: Omit<
      ColumnMapping,
      "id" | "source_id" | "created_at" | "updated_at"
    >
  ): Promise<ColumnMapping> => {
    return api.post<ColumnMapping>(`/sources/${sourceId}/mapping`, mapping);
  },

  // Delete column mapping for a source
  deleteMapping: async (sourceId: string): Promise<void> => {
    await api.delete(`/sources/${sourceId}/mapping`);
  },

  // Link two transactions as a transfer
  linkTransfer: async (
    transactionId: string,
    linkedTransactionId: string
  ): Promise<{ success: boolean; message: string }> => {
    return api.post(`/transactions/${transactionId}/link-transfer`, {
      linkedTransactionId,
    });
  },

  // Unlink a transfer
  unlinkTransfer: async (
    transactionId: string
  ): Promise<{ success: boolean; message: string }> => {
    return api.delete(`/transactions/${transactionId}/unlink-transfer`);
  },

  // Get suggested transfer matches for a transaction
  getSuggestedMatches: async (transactionId: string): Promise<any[]> => {
    return api.get(`/transactions/${transactionId}/suggest-matches`);
  },

  // Get all unlinked transfer candidates
  getTransferCandidates: async (): Promise<any[]> => {
    return api.get("/transfers/candidates");
  },
};
