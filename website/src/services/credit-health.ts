import { api } from "./api";
import type { CreditHealth, CreditHealthSummary } from "../types/credit-health";

export const creditHealthService = {
  getHealth: async (
    startDate?: string,
    endDate?: string
  ): Promise<CreditHealth[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);

    const query = params.toString();
    return api.get<CreditHealth[]>(`/credit-health${query ? `?${query}` : ""}`);
  },

  getSummary: async (
    startDate?: string,
    endDate?: string
  ): Promise<CreditHealthSummary> => {
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);

    const query = params.toString();
    return api.get<CreditHealthSummary>(
      `/credit-health/summary${query ? `?${query}` : ""}`
    );
  },
};


