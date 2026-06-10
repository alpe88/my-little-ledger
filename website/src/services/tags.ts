import { byNameAscending, createId, db, ensureLocalDbReady, nowIso } from "../lib/local-db";
import type { Tag } from "../types/budget";

export const tagService = {
  // Get all tags
  getAll: async (): Promise<Tag[]> => {
    await ensureLocalDbReady();
    return (await db.tags.toArray()).sort(byNameAscending);
  },

  // Create new tag
  create: async (tag: Omit<Tag, "id" | "created_at">): Promise<Tag> => {
    await ensureLocalDbReady();
    if (!tag.name) throw new Error("name is required");

    const existing = await db.tags.where("name").equals(tag.name).first();
    if (existing) throw new Error("Tag name already exists");

    const newTag = {
      ...tag,
      id: createId(),
      color: tag.color || "#757575",
      created_at: nowIso(),
    };

    await db.tags.add(newTag);
    return newTag;
  },

  // Delete tag
  delete: async (id: string): Promise<void> => {
    await ensureLocalDbReady();
    const existing = await db.tags.get(id);
    if (!existing) throw new Error("Tag not found");

    await db.transaction("rw", db.tags, db.transactionTags, async () => {
      await db.tags.delete(id);
      await db.transactionTags.where("tag_id").equals(id).delete();
    });
  },

  // Get tags for a transaction
  getForTransaction: async (transactionId: string): Promise<Tag[]> => {
    await ensureLocalDbReady();
    const links = await db.transactionTags.where("transaction_id").equals(transactionId).toArray();
    const tags = await db.tags.bulkGet(links.map((link) => link.tag_id));
    return tags.filter((tag): tag is Tag => Boolean(tag)).sort(byNameAscending);
  },

  // Add tag to transaction
  addToTransaction: async (
    transactionId: string,
    tagId: string
  ): Promise<void> => {
    await ensureLocalDbReady();
    const existing = await db.transactionTags
      .where("[transaction_id+tag_id]")
      .equals([transactionId, tagId])
      .first();
    if (existing) return;

    await db.transactionTags.add({
      id: createId(),
      transaction_id: transactionId,
      tag_id: tagId,
      created_at: nowIso(),
    });
  },

  // Remove tag from transaction
  removeFromTransaction: async (
    transactionId: string,
    tagId: string
  ): Promise<void> => {
    await ensureLocalDbReady();
    const deleted = await db.transactionTags
      .where("[transaction_id+tag_id]")
      .equals([transactionId, tagId])
      .delete();
    if (deleted === 0) throw new Error("Tag association not found");
  },
};


