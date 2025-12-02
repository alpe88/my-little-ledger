import { useState, useEffect } from "react";
import { tagService } from "../services/tags";
import type { Tag } from "../types/budget";

export function useTags() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  async function loadTags() {
    try {
      setLoading(true);
      setError(null);
      const data = await tagService.getAll();
      setTags(data);
    } catch (err) {
      setError(err as Error);
      console.error("Failed to load tags:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTags();
  }, []);

  async function createTag(tag: Omit<Tag, "id" | "created_at">) {
    try {
      const newTag = await tagService.create(tag);
      setTags((prev) => [...prev, newTag]);
      return newTag;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  async function deleteTag(id: string) {
    try {
      await tagService.delete(id);
      setTags((prev) => prev.filter((tag) => tag.id !== id));
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }

  return {
    tags,
    loading,
    error,
    refresh: loadTags,
    createTag,
    deleteTag,
  };
}


