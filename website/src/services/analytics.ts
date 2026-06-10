import { db, ensureLocalDbReady } from "../lib/local-db";
import type { CategorySpending, CashFlowSummary } from "../types/budget";

interface MonthlyTrend {
  month: string;
  income: number;
  expenses: number;
}

export const analyticsService = {
  // Get spending by category
  getByCategory: async (month?: string): Promise<CategorySpending[]> => {
    await ensureLocalDbReady();
    const [categories, transactions, splits] = await Promise.all([
      db.categories.toArray(),
      db.transactions.toArray(),
      db.transactionSplits.toArray(),
    ]);

    const parentCategories = categories.filter((category) => !category.parent_id);

    return parentCategories
      .map((parent) => {
        const categoryIds = new Set([
          parent.id,
          ...categories
            .filter((category) => category.parent_id === parent.id)
            .map((category) => category.id),
        ]);

        const directSpent = transactions
          .filter((transaction) => !month || transaction.date.startsWith(month))
          .filter((transaction) => transaction.type === "credit")
          .filter((transaction) => transaction.category_id && categoryIds.has(transaction.category_id))
          .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);

        const splitSpent = splits
          .filter((split) => split.amount < 0)
          .filter((split) => categoryIds.has(split.category_id))
          .filter((split) => {
            if (!month) return true;
            const transaction = transactions.find((item) => item.id === split.transaction_id);
            return Boolean(transaction?.date.startsWith(month));
          })
          .reduce((sum, split) => sum + Math.abs(split.amount), 0);

        const spent = directSpent + splitSpent;
        const allocated = parent.allocated_amount || 0;

        return {
          category_id: parent.id,
          category_name: parent.name,
          allocated,
          spent,
          remaining: allocated - spent,
          percentage_used: allocated > 0 ? (spent / allocated) * 100 : 0,
        };
      })
      .sort((left, right) => right.spent - left.spent);
  },

  // Get cash flow summary
  getCashFlow: async (filters?: {
    start?: string;
    end?: string;
  }): Promise<CashFlowSummary> => {
    await ensureLocalDbReady();
    const transactions = await db.transactions.toArray();
    const filteredTransactions = transactions.filter((transaction) => {
      if (filters?.start && transaction.date < filters.start) return false;
      if (filters?.end && transaction.date > filters.end) return false;
      return true;
    });

    const total_debits = filteredTransactions
      .filter((transaction) => transaction.type === "debit")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const total_credits = filteredTransactions
      .filter((transaction) => transaction.type === "credit")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      total_debits,
      total_credits,
      net_flow: filteredTransactions.reduce(
        (sum, transaction) =>
          sum + (transaction.type === "debit" ? transaction.amount : -transaction.amount),
        0
      ),
    };
  },

  // Get monthly trends
  getMonthlyTrends: async (): Promise<MonthlyTrend[]> => {
    await ensureLocalDbReady();
    const transactions = await db.transactions.toArray();
    const monthMap = new Map<string, MonthlyTrend>();

    for (const transaction of transactions) {
      const month = transaction.date.slice(0, 7);
      const trend = monthMap.get(month) ?? { month, income: 0, expenses: 0 };

      if (transaction.type === "debit") {
        trend.income += transaction.amount;
      } else {
        trend.expenses += transaction.amount;
      }

      monthMap.set(month, trend);
    }

    return [...monthMap.values()]
      .sort((left, right) => right.month.localeCompare(left.month))
      .slice(0, 12);
  },
};


