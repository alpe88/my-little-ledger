import { createId, db, ensureLocalDbReady, nowIso } from "../lib/local-db";
import type { TransactionSplit, CreateSplitsRequest } from "../types/split";

export async function getSplitsForTransaction(
  transactionId: string
): Promise<TransactionSplit[]> {
  await ensureLocalDbReady();
  return getJoinedSplits(transactionId);
}

export async function createSplits(
  transactionId: string,
  request: CreateSplitsRequest
): Promise<TransactionSplit[]> {
  await ensureLocalDbReady();
  const transaction = await db.transactions.get(transactionId);
  if (!transaction) throw new Error("Transaction not found");

  const totalSplit = request.splits.reduce((sum, split) => sum + (split.amount || 0), 0);
  if (Math.abs(totalSplit - transaction.amount) > 0.01) {
    throw new Error(
      `Split amounts (${totalSplit.toFixed(2)}) must equal transaction amount (${transaction.amount.toFixed(2)})`
    );
  }

  await db.transaction("rw", db.transactionSplits, db.transactions, async () => {
    await db.transactionSplits.where("transaction_id").equals(transactionId).delete();
    await db.transactionSplits.bulkAdd(
      request.splits.map((split) => ({
        id: createId(),
        transaction_id: transactionId,
        category_id: split.category_id,
        amount: split.amount,
        notes: split.notes ?? null,
        created_at: nowIso(),
      }))
    );
    await db.transactions.update(transactionId, { category_id: null, updated_at: nowIso() });
  });

  return getJoinedSplits(transactionId);
}

export async function deleteSplits(transactionId: string): Promise<void> {
  await ensureLocalDbReady();
  await db.transactionSplits.where("transaction_id").equals(transactionId).delete();
}

export async function deleteSplit(splitId: string): Promise<void> {
  await ensureLocalDbReady();
  const deleted = await db.transactionSplits.delete(splitId);
  return deleted;
}

async function getJoinedSplits(transactionId: string) {
  const [splits, categories] = await Promise.all([
    db.transactionSplits.where("transaction_id").equals(transactionId).toArray(),
    db.categories.toArray(),
  ]);

  return splits
    .sort((left, right) => left.created_at.localeCompare(right.created_at))
    .map((split) => {
      const category = categories.find((item) => item.id === split.category_id);
      return {
        ...split,
        category_name: category?.name,
        category_color: category?.color,
      };
    });
}

