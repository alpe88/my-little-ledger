import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Box,
  List,
  CircularProgress,
  Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useCategories } from "../hooks/use-categories";
import { CategoryTreeItem } from "../components/category-tree-item";
import { AddSubcategoryDialog } from "../components/add-subcategory-dialog";
import { BudgetWizard } from "../components/budget-wizard";
import type { BudgetCategory } from "../types/budget";

export const Route = createFileRoute("/budget")({
  component: BudgetAllocation,
});

function BudgetAllocation() {
  const {
    categories,
    flatCategories,
    loading,
    error,
    updateCategory,
    createCategory,
    deleteCategory,
  } = useCategories(true); // Get hierarchical structure

  const [newCategory, setNewCategory] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [subcategoryDialogOpen, setSubcategoryDialogOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState<BudgetCategory | null>(
    null
  );

  // Check if budget is empty and show wizard
  useEffect(() => {
    if (!loading && flatCategories.length === 10) {
      // Only default categories, no custom ones
      const hasAllocations = flatCategories.some(
        (cat) => cat.allocated_amount > 0
      );
      if (!hasAllocations) {
        // Show wizard on first visit
        setWizardOpen(true);
      }
    }
  }, [loading, flatCategories]);

  // Calculate total (only parent budgets in Budget + Tags model)
  const totalAllocated = categories.reduce(
    (sum, cat) => sum + (cat.allocated_amount || 0),
    0
  );

  async function handleUpdateAmount(id: string, amount: number) {
    try {
      await updateCategory(id, { allocated_amount: amount });
    } catch (err) {
      console.error("Failed to update category:", err);
    }
  }

  async function handleAddParentCategory() {
    if (newCategory) {
      const id = newCategory.toLowerCase().replace(/\s+/g, "-");
      try {
        await createCategory({
          id,
          name: newCategory,
          allocated_amount: parseFloat(newAmount) || 0,
          color: "#" + Math.floor(Math.random() * 16777215).toString(16),
          parent_id: null, // Top-level category
        });
        setNewCategory("");
        setNewAmount("");
      } catch (err) {
        console.error("Failed to create category:", err);
      }
    }
  }

  async function handleDeleteCategory(id: string) {
    if (confirm("Delete this category? This action cannot be undone.")) {
      try {
        await deleteCategory(id);
      } catch (err) {
        console.error("Failed to delete category:", err);
      }
    }
  }

  function handleOpenSubcategoryDialog(parentId: string) {
    const parent = findCategoryById(categories, parentId);
    if (parent) {
      setSelectedParent(parent);
      setSubcategoryDialogOpen(true);
    }
  }

  async function handleCreateSubcategory(
    name: string,
    parentId: string
  ) {
    const id = `${parentId}-${name.toLowerCase().replace(/\s+/g, "-")}`;
    try {
      await createCategory({
        id,
        name,
        allocated_amount: 0, // Tags have no budget
        parent_id: parentId,
      });
    } catch (err) {
      console.error("Failed to create tag:", err);
      throw err;
    }
  }

  async function handleWizardComplete(budgetData: Record<string, number>) {
    try {
      // Budget + Tags model: Set budgets on parent categories
      for (const [categoryId, amount] of Object.entries(budgetData)) {
        try {
          await updateCategory(categoryId, { allocated_amount: amount });
        } catch (err: any) {
          console.error(`Failed to set budget for ${categoryId}:`, err);
          throw err;
        }
      }
    } catch (err) {
      console.error("Failed to create budget from wizard:", err);
      throw err;
    }
  }

  // Helper to find category by ID in tree
  function findCategoryById(
    cats: BudgetCategory[],
    id: string
  ): BudgetCategory | null {
    for (const cat of cats) {
      if (cat.id === id) return cat;
      if (cat.subcategories) {
        const found = findCategoryById(cat.subcategories, id);
        if (found) return found;
      }
    }
    return null;
  }

  if (loading) {
    return (
      <Container maxWidth="md">
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md">
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to load categories: {error.message}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md">
      <Typography variant="h4" gutterBottom>
        Budget Allocation
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Set spending limits for each category and subcategory
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <Box>
              <Typography variant="h6" gutterBottom>
                Total Monthly Budget
              </Typography>
              <Typography variant="h3" color="primary">
                ${totalAllocated.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {categories.length} parent categories
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<AutoAwesomeIcon />}
              onClick={() => setWizardOpen(true)}
              size="large"
            >
              Build Budget Wizard
            </Button>
          </Box>

          {totalAllocated === 0 && (
            <Alert severity="info" sx={{ mt: 2 }}>
              <strong>New to budgeting?</strong> Use the <strong>Build Budget
              Wizard</strong> to answer simple questions about your expenses.
              We'll create a detailed budget for you!
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Budget Categories
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Set your monthly budget for each category. Click{" "}
            <strong>Add Tag</strong> to add tags for tracking spending breakdown.
          </Typography>

          <List>
            {categories.map((category) => (
              <CategoryTreeItem
                key={category.id}
                category={category}
                level={0}
                onUpdate={handleUpdateAmount}
                onDelete={handleDeleteCategory}
                onAddSubcategory={handleOpenSubcategoryDialog}
              />
            ))}
          </List>

          <Box sx={{ mt: 3, p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Add New Budget Category
            </Typography>
            <Box sx={{ display: "flex", gap: 2, mt: 2 }}>
              <TextField
                label="Category Name"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                size="small"
                placeholder="e.g., Housing, Utilities"
                fullWidth
              />
              <TextField
                label="Monthly Budget"
                type="number"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                size="small"
                sx={{ width: 150 }}
                InputProps={{
                  startAdornment: "$",
                }}
                helperText="Optional"
              />
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddParentCategory}
                disabled={!newCategory}
              >
                Add
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <AddSubcategoryDialog
        open={subcategoryDialogOpen}
        parentCategory={selectedParent}
        onClose={() => setSubcategoryDialogOpen(false)}
        onCreate={handleCreateSubcategory}
      />

      <BudgetWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onComplete={handleWizardComplete}
        existingCategories={categories}
      />
    </Container>
  );
}
