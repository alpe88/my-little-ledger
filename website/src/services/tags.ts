import { api } from "./api";
import type { Tag } from "../types/budget";

export const tagService = {
  // Get all tags
  getAll: async (): Promise<Tag[]> => {
    return api.get<Tag[]>("/tags");
  },

  // Create new tag
  create: async (tag: Omit<Tag, "id" | "created_at">): Promise<Tag> => {
    return api.post<Tag>("/tags", tag);
  },

  // Delete tag
  delete: async (id: string): Promise<void> => {
    await api.delete(`/tags/${id}`);
  },

  // Get tags for a transaction
  getForTransaction: async (transactionId: string): Promise<Tag[]> => {
    return api.get<Tag[]>(`/transactions/${transactionId}/tags`);
  },

  // Add tag to transaction
  addToTransaction: async (
    transactionId: string,
    tagId: string
  ): Promise<void> => {
    await api.post(`/transactions/${transactionId}/tags/${tagId}`, {});
  },

  // Remove tag from transaction
  removeFromTransaction: async (
    transactionId: string,
    tagId: string
  ): Promise<void> => {
    await api.delete(`/transactions/${transactionId}/tags/${tagId}`);
  },
};


