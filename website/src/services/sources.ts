import { api } from "./api";
import type { Source } from "../types/source";

export const sourceService = {
  getAll: async (): Promise<Source[]> => {
    return api.get<Source[]>("/sources");
  },

  create: async (
    source: Omit<Source, "id" | "created_at">
  ): Promise<Source> => {
    return api.post<Source>("/sources", source);
  },

  update: async (id: string, updates: Partial<Source>): Promise<Source> => {
    return api.put<Source>(`/sources/${id}`, updates);
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/sources/${id}`);
  },
};
