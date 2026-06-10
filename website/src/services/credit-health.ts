import { db, ensureLocalDbReady } from "../lib/local-db";
import type { CreditHealth, CreditHealthSummary } from "../types/credit-health";

export const creditHealthService = {
  getHealth: async (
    startDate?: string,
    endDate?: string
  ): Promise<CreditHealth[]> => {
    await ensureLocalDbReady();
    const [transactions, sources, categories] = await Promise.all([
      db.transactions.toArray(),
      db.sources.toArray(),
      db.categories.toArray(),
    ]);

    const healthBySource = new Map<string, CreditHealth>();

    for (const transaction of transactions) {
      if (startDate && transaction.date < startDate) continue;
      if (endDate && transaction.date > endDate) continue;

      const source = sources.find((item) => item.id === transaction.source);
      const category = categories.find((item) => item.id === transaction.category_id);
      const current = healthBySource.get(transaction.source) ?? {
        source: transaction.source,
        source_name: source?.name ?? transaction.source,
        source_type: source?.type ?? "other",
        total_charges: 0,
        total_payments: 0,
        total_interest: 0,
        charge_count: 0,
        payment_count: 0,
        net_change: 0,
        paid_in_full: false,
        payment_rate: "0",
      };

      const categoryName = category?.name;
      const isPayment = categoryName === "Credit Card Payment";
      const isTransfer = categoryName === "Transfer";
      const isInterest = categoryName === "Interest & Fees";

      if (transaction.type === "credit" && !isPayment && !isTransfer) {
        current.total_charges += Math.abs(transaction.amount);
        current.charge_count += 1;
      }

      if (isPayment) {
        current.total_payments += Math.abs(transaction.amount);
        current.payment_count += 1;
      }

      if (isInterest) {
        current.total_interest += Math.abs(transaction.amount);
      }

      healthBySource.set(transaction.source, current);
    }

    return [...healthBySource.values()]
      .filter((health) => health.total_charges > 0 || health.total_payments > 0)
      .map(addCreditMetrics)
      .sort((left, right) => left.source_name.localeCompare(right.source_name));
  },

  getSummary: async (
    startDate?: string,
    endDate?: string
  ): Promise<CreditHealthSummary> => {
    const health = await creditHealthService.getHealth(startDate, endDate);
    const total_charges = health.reduce((sum, item) => sum + item.total_charges, 0);
    const total_payments = health.reduce((sum, item) => sum + item.total_payments, 0);
    const total_interest = health.reduce((sum, item) => sum + item.total_interest, 0);

    return {
      total_charges,
      total_payments,
      total_interest,
      active_sources: health.length,
      net_debt: total_charges - total_payments,
      payment_rate: total_charges > 0 ? ((total_payments / total_charges) * 100).toFixed(1) : "0",
      carrying_balance: total_payments < total_charges,
    };
  },
};

function addCreditMetrics(health: CreditHealth): CreditHealth {
  return {
    ...health,
    net_change: health.total_charges - health.total_payments,
    paid_in_full: health.total_payments >= health.total_charges,
    payment_rate:
      health.total_charges > 0
        ? ((health.total_payments / health.total_charges) * 100).toFixed(1)
        : "0",
  };
}


