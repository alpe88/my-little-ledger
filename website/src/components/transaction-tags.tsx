import { useCallback, useState, useEffect } from "react";
import { tagService } from "../services/tags";
import { useTags } from "../hooks/use-tags";
import type { Tag } from "../types/budget";

interface TransactionTagsProps {
  transactionId: string;
}

export function TransactionTags({ transactionId }: TransactionTagsProps) {
  const { tags: allTags, createTag } = useTags();
  const [transactionTags, setTransactionTags] = useState<Tag[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newTagName, setNewTagName] = useState("");

  const loadTransactionTags = useCallback(async () => {
    try {
      const tags = await tagService.getForTransaction(transactionId);
      setTransactionTags(tags);
    } catch (err) {
      console.error("Failed to load transaction tags:", err);
    }
  }, [transactionId]);

  useEffect(() => {
    loadTransactionTags();
  }, [loadTransactionTags]);

  async function handleAddTag(tag: Tag | string) {
    setLoading(true);
    try {
      let tagToAdd: Tag;

      if (typeof tag === "string") {
        // Create new tag
        tagToAdd = await createTag({ name: tag });
      } else {
        tagToAdd = tag;
      }

      await tagService.addToTransaction(transactionId, tagToAdd.id);
      setTransactionTags((prev) => [...prev, tagToAdd]);
      setNewTagName("");
    } catch (err) {
      console.error("Failed to add tag:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveTag(tagId: string) {
    try {
      await tagService.removeFromTransaction(transactionId, tagId);
      setTransactionTags((prev) => prev.filter((t) => t.id !== tagId));
    } catch (err) {
      console.error("Failed to remove tag:", err);
    }
  }

  const availableTags = allTags.filter(
    (tag) => !transactionTags.some((t) => t.id === tag.id)
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-1">
        {transactionTags.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs"
            style={{
              backgroundColor: tag.color || "#e0e0e0",
              color: "#000000",
            }}
          >
            {tag.name}
            <button
              type="button"
              onClick={() => handleRemoveTag(tag.id)}
              className="font-bold leading-none"
            >
              ×
            </button>
          </span>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center rounded-full border border-border px-2 py-1 text-xs"
        >
          + Add
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">Add Tags</h3>
            <div className="mt-4 space-y-2">
              <label className="text-sm font-medium">Select or create tag</label>
              <input
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Type to search or create..."
                autoFocus
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="mt-3 max-h-40 space-y-1 overflow-auto rounded-md border border-border p-2">
              {availableTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleAddTag(tag)}
                  disabled={loading}
                  className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-muted disabled:opacity-60"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: tag.color || "#e0e0e0" }}
                  />
                  {tag.name}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <button
                type="button"
                onClick={() => newTagName && handleAddTag(newTagName)}
                disabled={!newTagName || loading}
                className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-60"
              >
                {loading ? "Adding..." : `Create "${newTagName}"`}
              </button>
            </div>
          {transactionTags.length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-muted-foreground">Current Tags:</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {transactionTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs"
                    style={{
                      backgroundColor: tag.color || "#e0e0e0",
                      color: "#000000",
                    }}
                  >
                    {tag.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag.id)}
                      className="font-bold leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

