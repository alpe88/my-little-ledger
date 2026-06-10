import { useState, useEffect } from "react";
import { getErrorMessage } from "../lib/errors";
import { sourceService } from "../services/sources";
import type { Source } from "../types/source";

export function useSources() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSources();
  }, []);

  async function loadSources() {
    try {
      setLoading(true);
      const data = await sourceService.getAll();
      setSources(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load sources"));
    } finally {
      setLoading(false);
    }
  }

  async function createSource(
    source: Omit<Source, "id" | "created_at">
  ): Promise<Source> {
    try {
      const newSource = await sourceService.create(source);
      setSources((prev) => [...prev, newSource]);
      return newSource;
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create source"));
      throw err;
    }
  }

  async function updateSource(
    id: string,
    updates: Partial<Source>
  ): Promise<Source> {
    try {
      const updated = await sourceService.update(id, updates);
      setSources((prev) => prev.map((s) => (s.id === id ? updated : s)));
      return updated;
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update source"));
      throw err;
    }
  }

  async function deleteSource(id: string): Promise<void> {
    try {
      await sourceService.delete(id);
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete source"));
      throw err;
    }
  }

  return {
    sources,
    loading,
    error,
    refresh: loadSources,
    createSource,
    updateSource,
    deleteSource,
  };
}


