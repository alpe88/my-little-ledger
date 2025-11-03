import { useState, useEffect } from "react";
import {
  Box,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Autocomplete,
  Stack,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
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

  useEffect(() => {
    loadTransactionTags();
  }, [transactionId]);

  async function loadTransactionTags() {
    try {
      const tags = await tagService.getForTransaction(transactionId);
      setTransactionTags(tags);
    } catch (err) {
      console.error("Failed to load transaction tags:", err);
    }
  }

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
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, alignItems: "center" }}>
        {transactionTags.map((tag) => (
          <Chip
            key={tag.id}
            label={tag.name}
            size="small"
            onDelete={() => handleRemoveTag(tag.id)}
            sx={{
              bgcolor: tag.color || "#e0e0e0",
              color: "#000",
            }}
          />
        ))}
        <Chip
          label="+"
          size="small"
          onClick={() => setOpen(true)}
          sx={{ cursor: "pointer" }}
          icon={<AddIcon fontSize="small" />}
        />
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Tags</DialogTitle>
        <DialogContent>
          <Autocomplete
            freeSolo
            options={availableTags}
            getOptionLabel={(option) =>
              typeof option === "string" ? option : option.name
            }
            value={null}
            inputValue={newTagName}
            onInputChange={(_, value) => setNewTagName(value)}
            onChange={(_, value) => {
              if (value) {
                handleAddTag(value);
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Select or create tag"
                placeholder="Type to search or create..."
                autoFocus
                sx={{ mt: 2 }}
              />
            )}
            renderOption={(props, option) => (
              <li {...props}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Box
                    sx={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      bgcolor: option.color || "#e0e0e0",
                    }}
                  />
                  {option.name}
                </Box>
              </li>
            )}
            disabled={loading}
          />

          {transactionTags.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="caption" color="text.secondary">
                Current Tags:
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap" }}>
                {transactionTags.map((tag) => (
                  <Chip
                    key={tag.id}
                    label={tag.name}
                    size="small"
                    onDelete={() => handleRemoveTag(tag.id)}
                    sx={{
                      bgcolor: tag.color || "#e0e0e0",
                      color: "#000",
                    }}
                  />
                ))}
              </Stack>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

