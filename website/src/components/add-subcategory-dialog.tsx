import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
} from "@mui/material";
import type { BudgetCategory } from "../types/budget";

interface AddSubcategoryDialogProps {
  open: boolean;
  parentCategory: BudgetCategory | null;
  onClose: () => void;
  onCreate: (name: string, parentId: string) => Promise<void>;
}

export function AddSubcategoryDialog({
  open,
  parentCategory,
  onClose,
  onCreate,
}: AddSubcategoryDialogProps) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !parentCategory) return;

    setSubmitting(true);
    try {
      await onCreate(name, parentCategory.id);
      handleClose();
    } catch (error) {
      console.error("Failed to create tag:", error);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setName("");
    onClose();
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          Add Tag to {parentCategory?.name}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
            <TextField
              label="Tag Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Mortgage, Food, Hotel, etc."
              required
              autoFocus
              fullWidth
              helperText="Tags help you see what you spent money on within this category"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!name || submitting}
          >
            {submitting ? "Creating..." : "Create Tag"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

