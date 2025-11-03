import { useState } from "react";
import {
  Box,
  ListItem,
  IconButton,
  TextField,
  Chip,
  Collapse,
  Button,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import type { BudgetCategory } from "../types/budget";
import { calculateCategoryTotal } from "../types/budget";

interface CategoryTreeItemProps {
  category: BudgetCategory;
  level?: number;
  onUpdate: (id: string, amount: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAddSubcategory: (parentId: string) => void;
}

export function CategoryTreeItem({
  category,
  level = 0,
  onUpdate,
  onDelete,
  onAddSubcategory,
}: CategoryTreeItemProps) {
  const [expanded, setExpanded] = useState(true);
  const [localValue, setLocalValue] = useState<string>("");
  const hasSubcategories =
    category.subcategories && category.subcategories.length > 0;

  // Budget + Tags model:
  // - level 0 = Budget category (has editable budget)
  // - level 1+ = Tag (no budget, just name)
  const isParent = level === 0;
  const isTag = level > 0;

  // Initialize local value from category
  const displayValue = localValue !== "" 
    ? localValue 
    : (category.allocated_amount || 0).toString();

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Just update local state while typing
    setLocalValue(e.target.value);
  }

  function handleAmountBlur(e: React.FocusEvent<HTMLInputElement>) {
    // Save to database when done
    const amount = parseFloat(e.target.value) || 0;
    onUpdate(category.id, amount);
    setLocalValue(""); // Reset local state
  }

  return (
    <Box>
      <ListItem
        sx={{
          pl: level * 4,
          borderLeft: level > 0 ? "2px solid #e0e0e0" : "none",
          ml: level > 0 ? 2 : 0,
          "&:hover": {
            bgcolor: "action.hover",
          },
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", width: "100%" }}>
          {/* Expand/Collapse button */}
          {hasSubcategories ? (
            <IconButton
              size="small"
              onClick={() => setExpanded(!expanded)}
              sx={{ mr: 1 }}
            >
              {expanded ? <ExpandMoreIcon /> : <ChevronRightIcon />}
            </IconButton>
          ) : (
            <Box sx={{ width: 40 }} /> // Spacer for alignment
          )}

          {/* Category Info */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flex: 1,
            }}
          >
            <Chip
              label={category.name}
              size="small"
              sx={{
                bgcolor: isTag ? "#9E9E9E" : (category.color || "#757575"),
                color: "white",
                fontWeight: isParent ? "bold" : "normal",
              }}
            />
            {isParent && hasSubcategories && (
              <Chip
                label={`${category.subcategories?.length} tags`}
                size="small"
                variant="outlined"
              />
            )}
            {isTag && (
              <Chip
                label="Tag"
                size="small"
                variant="outlined"
                sx={{ fontSize: "0.7rem" }}
              />
            )}
          </Box>

          {/* Actions */}
          <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
            {isParent && (
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() => onAddSubcategory(category.id)}
                variant="outlined"
              >
                Add Tag
              </Button>
            )}
            <IconButton
              edge="end"
              onClick={() => onDelete(category.id)}
              size="small"
              color="error"
            >
              <DeleteIcon />
            </IconButton>
          </Box>
        </Box>

        {/* Amount Input - Only for parent (budget) categories */}
        {isParent && (
          <Box sx={{ ml: 5, mt: 1, width: "100%" }}>
            <TextField
              type="number"
              value={displayValue}
              onChange={handleAmountChange}
              onBlur={handleAmountBlur}
              size="small"
              sx={{ width: 200 }}
              InputProps={{
                startAdornment: "$",
              }}
              helperText="Monthly budget"
            />
          </Box>
        )}
        {/* Tags have no budget field */}
      </ListItem>

      {/* Subcategories */}
      {hasSubcategories && (
        <Collapse in={expanded} timeout="auto" unmountOnExit>
          <Box>
            {category.subcategories!.map((sub) => (
              <CategoryTreeItem
                key={sub.id}
                category={sub}
                level={level + 1}
                onUpdate={onUpdate}
                onDelete={onDelete}
                onAddSubcategory={onAddSubcategory}
              />
            ))}
          </Box>
        </Collapse>
      )}
    </Box>
  );
}

