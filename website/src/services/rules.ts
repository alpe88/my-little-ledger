import { createId, db, ensureLocalDbReady, nowIso } from "../lib/local-db";
import type { TransactionRule, RuleSuggestion } from "../types/rule";

export const ruleService = {
  getAll: async (): Promise<TransactionRule[]> => {
    await ensureLocalDbReady();
    return getJoinedRules();
  },

  create: async (
    rule: Omit<
      TransactionRule,
      "id" | "created_at" | "category_name" | "source_name"
    >
  ): Promise<TransactionRule> => {
    await ensureLocalDbReady();
    validateRule(rule);

    const newRule: TransactionRule = {
      ...rule,
      id: createId(),
      source_id: rule.source_id || null,
      priority: rule.priority || 0,
      created_at: nowIso(),
    };

    await db.transactionRules.add(newRule);
    return addJoinedRuleFields(newRule, await db.categories.toArray(), await db.sources.toArray());
  },

  update: async (
    id: string,
    updates: Partial<TransactionRule>
  ): Promise<TransactionRule> => {
    await ensureLocalDbReady();
    const existing = await db.transactionRules.get(id);
    if (!existing) throw new Error("Rule not found");

    const updated: TransactionRule = {
      ...existing,
      ...updates,
      source_id: "source_id" in updates ? updates.source_id ?? null : existing.source_id,
    };

    validateRule(updated);
    await db.transactionRules.put(updated);
    return addJoinedRuleFields(updated, await db.categories.toArray(), await db.sources.toArray());
  },

  delete: async (id: string): Promise<void> => {
    await ensureLocalDbReady();
    const existing = await db.transactionRules.get(id);
    if (!existing) throw new Error("Rule not found");
    await db.transactionRules.delete(id);
  },

  applyRules: async (
    sourceId?: string
  ): Promise<{ categorized: number; total: number }> => {
    await ensureLocalDbReady();
    const uncategorized = await db.transactions
      .filter((transaction) => {
        if (transaction.category_id) return false;
        if (sourceId && transaction.source !== sourceId) return false;
        return true;
      })
      .toArray();

    let categorized = 0;
    await db.transaction("rw", db.transactions, db.transactionRules, async () => {
      for (const transaction of uncategorized) {
        const rule = await findMatchingRule(transaction.description, transaction.source);
        if (!rule) continue;

        await db.transactions.update(transaction.id, {
          category_id: rule.category_id,
          updated_at: nowIso(),
        });
        categorized += 1;
      }
    });

    return { categorized, total: uncategorized.length };
  },

  getSuggestion: async (
    description: string,
    sourceId?: string
  ): Promise<RuleSuggestion> => {
    await ensureLocalDbReady();
    if (!description) throw new Error("description is required");

    const rule = await findMatchingRule(description, sourceId);
    if (!rule) return { matched: false };

    const category = await db.categories.get(rule.category_id);
    return {
      matched: true,
      rule: {
        id: rule.id,
        pattern: rule.pattern,
        match_type: rule.match_type,
      },
      category: category
        ? {
            id: category.id,
            name: category.name,
          }
        : undefined,
    };
  },
};

function validateRule(rule: Partial<TransactionRule>) {
  if (!rule.pattern || !rule.match_type || !rule.category_id) {
    throw new Error("pattern, match_type, and category_id are required");
  }

  if (!["contains", "starts_with", "exact"].includes(rule.match_type)) {
    throw new Error("match_type must be contains, starts_with, or exact");
  }
}

async function findMatchingRule(description: string, sourceId?: string | null) {
  const rules = await db.transactionRules
    .filter((rule) => !rule.source_id || rule.source_id === sourceId)
    .toArray();

  return rules.sort(sortRules).find((rule) => doesRuleMatch(rule, description)) ?? null;
}

function doesRuleMatch(rule: TransactionRule, description: string) {
  const normalizedDescription = description.toUpperCase();
  const normalizedPattern = rule.pattern.toUpperCase();

  if (rule.match_type === "exact") return normalizedDescription === normalizedPattern;
  if (rule.match_type === "starts_with") return normalizedDescription.startsWith(normalizedPattern);
  return normalizedDescription.includes(normalizedPattern);
}

function sortRules(left: TransactionRule, right: TransactionRule) {
  if (right.priority !== left.priority) return right.priority - left.priority;
  return right.created_at.localeCompare(left.created_at);
}

async function getJoinedRules() {
  const [rules, categories, sources] = await Promise.all([
    db.transactionRules.toArray(),
    db.categories.toArray(),
    db.sources.toArray(),
  ]);

  return rules.sort(sortRules).map((rule) => addJoinedRuleFields(rule, categories, sources));
}

function addJoinedRuleFields(
  rule: TransactionRule,
  categories: Array<{ id: string; name: string }>,
  sources: Array<{ id: string; name: string }>
) {
  return {
    ...rule,
    category_name: categories.find((category) => category.id === rule.category_id)?.name,
    source_name: sources.find((source) => source.id === rule.source_id)?.name,
  };
}


