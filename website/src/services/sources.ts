import { byNameAscending, createId, db, ensureLocalDbReady, nowIso } from "../lib/local-db";
import type { Source, SourceBalance, NetWorth } from "../types/source";

export const sourceService = {
  getAll: async (): Promise<Source[]> => {
    await ensureLocalDbReady();
    return (await db.sources.toArray()).sort(byNameAscending);
  },

  create: async (
    source: Omit<Source, "id" | "created_at">
  ): Promise<Source> => {
    await ensureLocalDbReady();
    const newSource: Source = {
      ...source,
      id: createId(),
      parser_name: source.parser_name ?? null,
      starting_balance: source.starting_balance ?? 0,
      starting_balance_date: source.starting_balance_date ?? null,
      account_type: source.account_type ?? (source.type === "credit_card" ? "liability" : "asset"),
      include_in_net_worth: source.include_in_net_worth ?? true,
      created_at: nowIso(),
    };

    await db.sources.add(newSource);
    return newSource;
  },

  update: async (id: string, updates: Partial<Source>): Promise<Source> => {
    await ensureLocalDbReady();
    const existing = await db.sources.get(id);
    if (!existing) throw new Error("Source not found");

    const updated: Source = {
      ...existing,
      ...updates,
      parser_name: "parser_name" in updates ? updates.parser_name ?? null : existing.parser_name,
      starting_balance_date:
        "starting_balance_date" in updates
          ? updates.starting_balance_date ?? null
          : existing.starting_balance_date,
      account_type:
        updates.account_type ?? existing.account_type ?? (updates.type === "credit_card" ? "liability" : "asset"),
      include_in_net_worth:
        "include_in_net_worth" in updates
          ? Boolean(updates.include_in_net_worth)
          : existing.include_in_net_worth,
    };

    await db.sources.put(updated);
    return updated;
  },

  delete: async (id: string): Promise<void> => {
    await ensureLocalDbReady();
    const existing = await db.sources.get(id);
    if (!existing) throw new Error("Source not found");

    await db.transaction("rw", db.sources, db.transactions, db.sourceMappings, async () => {
      await db.sources.delete(id);
      await db.transactions.where("source").equals(id).delete();
      await db.sourceMappings.where("source_id").equals(id).delete();
    });
  },

  // Get all sources with calculated balances
  getBalances: async (): Promise<SourceBalance[]> => {
    await ensureLocalDbReady();
    const sources = await db.sources.toArray();
    const transactions = await db.transactions.toArray();

    return sources.sort(byNameAscending).map((source) => {
      const transaction_total = getTransactionTotalForSource(source, transactions);
      return {
        ...source,
        current_balance: (source.starting_balance || 0) + transaction_total,
        transaction_total,
      };
    });
  },

  // Get net worth summary
  getNetWorth: async (): Promise<NetWorth> => {
    await ensureLocalDbReady();
    const balances = await sourceService.getBalances();
    const includedBalances = balances.filter((source) => source.include_in_net_worth !== false);

    const total_assets = includedBalances
      .filter((source) => source.account_type === "asset")
      .reduce((sum, source) => sum + source.current_balance, 0);

    const total_liabilities = includedBalances
      .filter((source) => source.account_type === "liability")
      .reduce((sum, source) => sum + Math.abs(source.current_balance), 0);

    return {
      total_assets,
      total_liabilities,
      net_worth: total_assets - total_liabilities,
    };
  },
};

function getTransactionTotalForSource(
  source: Source,
  transactions: Array<{ source: string; date: string; amount: number; transfer_linked_transaction_id?: string | null }>
) {
  return transactions
    .filter((transaction) => transaction.source === source.id)
    .filter((transaction) => !transaction.transfer_linked_transaction_id)
    .filter((transaction) => !source.starting_balance_date || transaction.date >= source.starting_balance_date)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}
