import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Alert,
  Chip,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import type { Transaction } from "../types/budget";
import type { BudgetCategory } from "../types/budget";
import type { CreateSplitRequest } from "../types/split";

interface SplitTransactionDialogProps {
  open: boolean;
  transaction: Transaction | null;
  categories: BudgetCategory[];
  onClose: () => void;
  onSave: (splits: CreateSplitRequest[]) => Promise<void>;
}

interface SplitEntry {
  id: string; // Temporary local ID
  category_id: string;
  amount: string; // String for input control
  notes: string;
}

export function SplitTransactionDialog({
  open,
  transaction,
  categories,
  onClose,
  onSave,
}: SplitTransactionDialogProps) {
  const [splits, setSplits] = useState<SplitEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize with one empty split
  useEffect(() => {
    if (open && transaction) {
      setSplits([
        {
          id: crypto.randomUUID(),
          category_id: "",
          amount: "",
          notes: "",
        },
      ]);
      setError(null);
    }
  }, [open, transaction]);

  const transactionAmount = transaction?.amount || 0;
  const splitTotal = splits.reduce(
    (sum, s) => sum + (parseFloat(s.amount) || 0),
    0
  );
  const remaining = transactionAmount - splitTotal;
  const isValid = Math.abs(remaining) < 0.01; // Allow 1 cent rounding error

  function handleAddSplit() {
    setSplits([
      ...splits,
      {
        id: crypto.randomUUID(),
        category_id: "",
        amount: remaining.toFixed(2),
        notes: "",
      },
    ]);
  }

  function handleRemoveSplit(id: string) {
    if (splits.length === 1) return; // Keep at least one
    setSplits(splits.filter((s) => s.id !== id));
  }

  function handleUpdateSplit(
    id: string,
    field: keyof SplitEntry,
    value: string
  ) {
    setSplits(
      splits.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  }

  async function handleSave() {
    if (!isValid) {
      setError(
        `Split total ($${splitTotal.toFixed(2)}) must equal transaction amount ($${transactionAmount.toFixed(2)})`
      );
      return;
    }

    const hasEmptyCategory = splits.some((s) => !s.category_id);
    if (hasEmptyCategory) {
      setError("All splits must have a category selected");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const splitRequests: CreateSplitRequest[] = splits.map((s) => ({
        category_id: s.category_id,
        amount: parseFloat(s.amount) || 0,
        notes: s.notes || undefined,
      }));

      await onSave(splitRequests);
      handleClose();
    } catch (err: any) {
      setError(err.message || "Failed to save splits");
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setSplits([]);
    setError(null);
    onClose();
  }

  if (!transaction) return null;

  // Get flat list of categories (parent + children)
  const flatCategories: BudgetCategory[] = [];
  categories.forEach((cat) => {
    flatCategories.push(cat);
    if (cat.subcategories) {
      cat.subcategories.forEach((sub) => flatCategories.push(sub));
    }
  });

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Split Transaction
        <Typography variant="body2" color="text.secondary">
          {transaction.description}
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mb: 2, p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
            <Typography variant="body2">Transaction Amount:</Typography>
            <Typography variant="body1" fontWeight="medium">
              ${Math.abs(transactionAmount).toFixed(2)}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
            <Typography variant="body2">Split Total:</Typography>
            <Typography
              variant="body1"
              fontWeight="medium"
              color={isValid ? "success.main" : "warning.main"}
            >
              ${Math.abs(splitTotal).toFixed(2)}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography variant="body2">Remaining:</Typography>
            <Typography
              variant="body1"
              fontWeight="bold"
              color={Math.abs(remaining) < 0.01 ? "success.main" : "error.main"}
            >
              ${Math.abs(remaining).toFixed(2)}
            </Typography>
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {splits.map((split, index) => (
            <Box
              key={split.id}
              sx={{
                display: "flex",
                gap: 1,
                alignItems: "flex-start",
                p: 2,
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
              }}
            >
              <Typography variant="body2" sx={{ mt: 2, minWidth: 30 }}>
                #{index + 1}
              </Typography>

              <FormControl sx={{ flex: 1 }} size="small">
                <InputLabel>Category</InputLabel>
                <Select
                  value={split.category_id}
                  label="Category"
                  onChange={(e) =>
                    handleUpdateSplit(split.id, "category_id", e.target.value)
                  }
                >
                  {flatCategories.map((cat) => (
                    <MenuItem key={cat.id} value={cat.id}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: "50%",
                            bgcolor: cat.color || "#757575",
                          }}
                        />
                        {cat.name}
                        {cat.parent_id && (
                          <Chip label="Tag" size="small" sx={{ ml: 1 }} />
                        )}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                type="number"
                label="Amount"
                value={split.amount}
                onChange={(e) =>
                  handleUpdateSplit(split.id, "amount", e.target.value)
                }
                size="small"
                sx={{ width: 120 }}
                InputProps={{
                  startAdornment: "$",
                }}
              />

              <TextField
                label="Notes (optional)"
                value={split.notes}
                onChange={(e) =>
                  handleUpdateSplit(split.id, "notes", e.target.value)
                }
                size="small"
                sx={{ flex: 1 }}
              />

              <IconButton
                onClick={() => handleRemoveSplit(split.id)}
                disabled={splits.length === 1}
                size="small"
                color="error"
              >
                <DeleteIcon />
              </IconButton>
            </Box>
          ))}
        </Box>

        <Button
          startIcon={<AddIcon />}
          onClick={handleAddSplit}
          sx={{ mt: 2 }}
          variant="outlined"
        >
          Add Split
        </Button>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!isValid || submitting}
        >
          {submitting ? "Saving..." : "Save Splits"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}


