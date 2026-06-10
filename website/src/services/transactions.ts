import type { Transaction, ColumnMapping, CSVPreview } from "../types/budget";
import { parseWithMapping, previewCSV } from "../lib/csv";
import {
  byDateDescending,
  createId,
  db,
  ensureLocalDbReady,
  nowIso,
  type LocalTransaction,
} from "../lib/local-db";

interface ImportResponse {
  success: boolean;
  count: number;
  message: string;
}

interface TransferCandidate extends LocalTransaction {
  source_name: string;
  source_type: string;
}

interface SuggestedTransferMatch extends TransferCandidate {
  match_score: number;
  amount_difference: number;
  date_difference_days: number;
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
    await ensureLocalDbReady();
    const transactions = await db.transactions.toArray();

    return transactions
      .filter((transaction) => matchesFilters(transaction, filters))
      .sort(byDateDescending);
  },

  // Get single transaction
  getById: async (id: string): Promise<Transaction> => {
    await ensureLocalDbReady();
    const transaction = await db.transactions.get(id);
    if (!transaction) throw new Error("Transaction not found");
    return transaction;
  },

  // Create new transaction
  create: async (
    transaction: Omit<Transaction, "id">
  ): Promise<Transaction> => {
    await ensureLocalDbReady();
    const now = nowIso();
    const newTransaction: LocalTransaction = {
      ...transaction,
      id: createId(),
      created_at: now,
      updated_at: now,
    };

    await db.transactions.add(newTransaction);
    return newTransaction;
  },

  // Update transaction
  update: async (
    id: string,
    updates: Partial<Transaction>
  ): Promise<Transaction> => {
    await ensureLocalDbReady();
    const existing = await db.transactions.get(id);
    if (!existing) throw new Error("Transaction not found");

    const updated: LocalTransaction = {
      ...existing,
      ...updates,
      category_id: "category_id" in updates ? updates.category_id ?? null : existing.category_id,
      updated_at: nowIso(),
    };

    await db.transactions.put(updated);
    return updated;
  },

  // Delete transaction
  delete: async (id: string): Promise<void> => {
    await ensureLocalDbReady();
    await db.transaction("rw", db.transactions, db.transactionSplits, db.transactionTags, async () => {
      const deleted = await db.transactions.delete(id);
      await db.transactionSplits.where("transaction_id").equals(id).delete();
      await db.transactionTags.where("transaction_id").equals(id).delete();
      return deleted;
    });
  },

  // Delete ALL transactions
  deleteAll: async (): Promise<{
    success: boolean;
    deleted: number;
    message: string;
  }> => {
    await ensureLocalDbReady();
    const deleted = await db.transactions.count();

    await db.transaction("rw", db.transactions, db.transactionSplits, db.transactionTags, async () => {
      await db.transactions.clear();
      await db.transactionSplits.clear();
      await db.transactionTags.clear();
    });

    return {
      success: true,
      deleted,
      message: `Deleted ${deleted} transactions`,
    };
  },

  // Import CSV
  importCSV: async (
    csvText: string,
    sourceId: string
  ): Promise<ImportResponse> => {
    await ensureLocalDbReady();
    const source = await db.sources.get(sourceId);
    if (!source) throw new Error("Source not found");

    const mapping = await db.sourceMappings.where("source_id").equals(sourceId).first();
    if (!mapping) {
      throw new Error("Save a column mapping for this source before importing");
    }

    const parsedTransactions = parseWithMapping(csvText, mapping);
    const now = nowIso();
    const transactions: LocalTransaction[] = parsedTransactions.map((transaction) => ({
      id: createId(),
      date: transaction.date,
      description: transaction.description,
      amount: transaction.amount,
      type: transaction.amount >= 0 ? "debit" : "credit",
      category_id: null,
      source: sourceId,
      notes: transaction.notes ?? null,
      imported: true,
      created_at: now,
      updated_at: now,
    }));

    await db.transactions.bulkAdd(transactions);

    return {
      success: true,
      count: transactions.length,
      message: `Imported ${transactions.length} transactions`,
    };
  },

  // Preview CSV (get headers and sample rows)
  previewCSV: async (csvText: string): Promise<CSVPreview> => {
    return previewCSV(csvText);
  },

  // Get column mapping for a source
  getMapping: async (sourceId: string): Promise<ColumnMapping> => {
    await ensureLocalDbReady();
    const mapping = await db.sourceMappings.where("source_id").equals(sourceId).first();
    if (!mapping) throw new Error("No mapping found for this source");
    return mapping;
  },

  // Save column mapping for a source
  saveMapping: async (
    sourceId: string,
    mapping: Omit<
      ColumnMapping,
      "id" | "source_id" | "created_at" | "updated_at"
    >
  ): Promise<ColumnMapping> => {
    await ensureLocalDbReady();
    validateMapping(mapping);

    const now = nowIso();
    const existing = await db.sourceMappings.where("source_id").equals(sourceId).first();
    const savedMapping: ColumnMapping = {
      ...existing,
      ...mapping,
      id: existing?.id ?? createId(),
      source_id: sourceId,
      date_format: mapping.date_format || "MM/DD/YYYY",
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };

    await db.sourceMappings.put(savedMapping);
    return savedMapping;
  },

  // Delete column mapping for a source
  deleteMapping: async (sourceId: string): Promise<void> => {
    await ensureLocalDbReady();
    const deleted = await db.sourceMappings.where("source_id").equals(sourceId).delete();
    if (deleted === 0) throw new Error("Mapping not found");
  },

  // Link two transactions as a transfer
  linkTransfer: async (
    transactionId: string,
    linkedTransactionId: string
  ): Promise<{ success: boolean; message: string }> => {
    await ensureLocalDbReady();
    const [transaction, linkedTransaction] = await Promise.all([
      db.transactions.get(transactionId),
      db.transactions.get(linkedTransactionId),
    ]);

    if (!transaction) throw new Error("Transaction not found");
    if (!linkedTransaction) throw new Error("Linked transaction not found");

    await db.transaction("rw", db.transactions, async () => {
      await db.transactions.update(transactionId, {
        transfer_linked_transaction_id: linkedTransactionId,
        updated_at: nowIso(),
      });
      await db.transactions.update(linkedTransactionId, {
        transfer_linked_transaction_id: transactionId,
        updated_at: nowIso(),
      });
    });

    return { success: true, message: "Transactions linked as transfer" };
  },

  // Unlink a transfer
  unlinkTransfer: async (
    transactionId: string
  ): Promise<{ success: boolean; message: string }> => {
    await ensureLocalDbReady();
    const transaction = await db.transactions.get(transactionId);
    if (!transaction) throw new Error("Transaction not found");

    await db.transaction("rw", db.transactions, async () => {
      if (transaction.transfer_linked_transaction_id) {
        await db.transactions.update(transaction.transfer_linked_transaction_id, {
          transfer_linked_transaction_id: null,
          updated_at: nowIso(),
        });
      }

      await db.transactions.update(transactionId, {
        transfer_linked_transaction_id: null,
        updated_at: nowIso(),
      });
    });

    return { success: true, message: "Transfer link removed" };
  },

  // Get suggested transfer matches for a transaction
  getSuggestedMatches: async (transactionId: string): Promise<SuggestedTransferMatch[]> => {
    await ensureLocalDbReady();
    const transaction = await db.transactions.get(transactionId);
    if (!transaction) throw new Error("Transaction not found");
    if (transaction.transfer_linked_transaction_id) return [];

    return getSuggestedMatches(transaction);
  },

  // Get all unlinked transfer candidates
  getTransferCandidates: async (): Promise<TransferCandidate[]> => {
    await ensureLocalDbReady();
    const transferCategory = await db.categories.get("credit-card-payment");
    if (!transferCategory) return [];

    const [transactions, sources] = await Promise.all([
      db.transactions
        .where("category_id")
        .equals(transferCategory.id)
        .filter((transaction) => !transaction.transfer_linked_transaction_id)
        .toArray(),
      db.sources.toArray(),
    ]);

    return transactions.sort(byDateDescending).map((transaction) => addSourceFields(transaction, sources));
  },
};

function matchesFilters(
  transaction: Transaction,
  filters?: {
    start?: string;
    end?: string;
    category?: string;
    source?: string;
    type?: "debit" | "credit";
  }
) {
  if (!filters) return true;
  if (filters.start && transaction.date < filters.start) return false;
  if (filters.end && transaction.date > filters.end) return false;
  if (filters.category && transaction.category_id !== filters.category) return false;
  if (filters.source && transaction.source !== filters.source) return false;
  if (filters.type && transaction.type !== filters.type) return false;
  return true;
}

function validateMapping(mapping: Partial<ColumnMapping>) {
  if (!mapping.date_column || !mapping.description_column || !mapping.amount_format) {
    throw new Error("date_column, description_column, and amount_format are required");
  }

  if (mapping.amount_format === "single" && !mapping.amount_column) {
    throw new Error("amount_column is required when amount_format is 'single'");
  }

  if (mapping.amount_format === "split" && (!mapping.debit_column || !mapping.credit_column)) {
    throw new Error("debit_column and credit_column are required when amount_format is 'split'");
  }
}

async function getSuggestedMatches(transaction: LocalTransaction): Promise<SuggestedTransferMatch[]> {
  const [transactions, sources] = await Promise.all([
    db.transactions
      .filter((candidate) => {
        if (candidate.id === transaction.id) return false;
        if (candidate.source === transaction.source) return false;
        if (candidate.transfer_linked_transaction_id) return false;
        if (!isWithinDays(candidate.date, transaction.date, 7)) return false;

        const targetAmount = Math.abs(transaction.amount);
        const amountDiffPercent = Math.abs(Math.abs(candidate.amount) - targetAmount) / targetAmount;
        return amountDiffPercent <= 0.05;
      })
      .toArray(),
    db.sources.toArray(),
  ]);

  return transactions
    .map((candidate) => scoreTransferMatch(transaction, candidate, sources))
    .sort((left, right) => right.match_score - left.match_score)
    .slice(0, 10);
}

function scoreTransferMatch(
  transaction: LocalTransaction,
  candidate: LocalTransaction,
  sources: Array<{ id: string; name: string; type: string }>
): SuggestedTransferMatch {
  const targetAmount = Math.abs(transaction.amount);
  const amountDifference = Math.abs(Math.abs(candidate.amount) - targetAmount);
  const amountDiffPercent = targetAmount > 0 ? (amountDifference / targetAmount) * 100 : 0;
  const dateDifferenceDays = getDateDifferenceDays(candidate.date, transaction.date);
  let score = 100 - amountDiffPercent * 2 - dateDifferenceDays * 5;

  if (transaction.type !== candidate.type) score += 10;
  if (
    transaction.category_id === "credit-card-payment" ||
    candidate.category_id === "credit-card-payment"
  ) {
    score += 15;
  }

  return {
    ...addSourceFields(candidate, sources),
    match_score: Math.max(0, Math.min(100, Math.round(score))),
    amount_difference: amountDifference,
    date_difference_days: Math.round(dateDifferenceDays),
  };
}

function addSourceFields(
  transaction: LocalTransaction,
  sources: Array<{ id: string; name: string; type: string }>
): TransferCandidate {
  const source = sources.find((item) => item.id === transaction.source);
  return {
    ...transaction,
    source_name: source?.name ?? transaction.source,
    source_type: source?.type ?? "other",
  };
}

function isWithinDays(leftDate: string, rightDate: string, days: number) {
  return getDateDifferenceDays(leftDate, rightDate) <= days;
}

function getDateDifferenceDays(leftDate: string, rightDate: string) {
  const difference = Math.abs(new Date(leftDate).getTime() - new Date(rightDate).getTime());
  return difference / (1000 * 60 * 60 * 24);
}
