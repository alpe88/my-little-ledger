import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  Card,
  CardContent,
  LinearProgress,
} from "@mui/material";
import type { BudgetCategory } from "../types/budget";

interface BudgetWizardProps {
  open: boolean;
  onClose: () => void;
  onComplete: (budgetData: Record<string, number>) => Promise<void>;
  existingCategories: BudgetCategory[];
}

// Common expense questions for Budget + Tags model
const EXPENSE_QUESTIONS = [
  { id: "housing", label: "Housing (rent, mortgage)", placeholder: "2000" },
  { id: "utilities", label: "Utilities (electric, water, internet)", placeholder: "300" },
  { id: "food-dining", label: "Food & Dining (groceries, restaurants)", placeholder: "600" },
  { id: "transportation", label: "Transportation (gas, car payment, insurance)", placeholder: "400" },
  { id: "healthcare", label: "Healthcare (insurance, medications)", placeholder: "200" },
  { id: "shopping", label: "Shopping (clothes, household items)", placeholder: "300" },
  { id: "entertainment", label: "Entertainment (streaming, hobbies)", placeholder: "150" },
  { id: "travel", label: "Travel (vacations, trips)", placeholder: "200" },
  { id: "savings", label: "Savings", placeholder: "500" },
  { id: "other", label: "Other expenses", placeholder: "100" },
];

export function BudgetWizard({
  open,
  onClose,
  onComplete,
  existingCategories: _existingCategories,
}: BudgetWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [budgetData, setBudgetData] = useState<Record<string, number>>({});
  const [inputValue, setInputValue] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = EXPENSE_QUESTIONS[currentStep];
  const totalSteps = EXPENSE_QUESTIONS.length;
  const progress = ((currentStep + 1) / totalSteps) * 100;

  function handleAmountChange(value: string) {
    setInputValue(value);
  }

  function commitAmount(categoryId: string, value: string) {
    const amount = parseFloat(value);
    if (value && !isNaN(amount) && amount > 0) {
      setBudgetData({ ...budgetData, [categoryId]: amount });
    } else {
      const newData = { ...budgetData };
      delete newData[categoryId];
      setBudgetData(newData);
    }
  }

  function handleNext() {
    if (inputValue) {
      commitAmount(currentQuestion.id, inputValue);
    }

    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
      // Load existing value for next question
      const nextQuestion = EXPENSE_QUESTIONS[currentStep + 1];
      setInputValue(budgetData[nextQuestion.id]?.toString() || "");
    }
  }

  function handleBack() {
    if (inputValue) {
      commitAmount(currentQuestion.id, inputValue);
    }

    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      // Load existing value for previous question
      const prevQuestion = EXPENSE_QUESTIONS[currentStep - 1];
      setInputValue(budgetData[prevQuestion.id]?.toString() || "");
    }
  }

  async function handleFinish() {
    if (inputValue) {
      commitAmount(currentQuestion.id, inputValue);
    }

    setSubmitting(true);
    try {
      await onComplete(budgetData);
      handleClose();
    } catch (err) {
      console.error("Failed to create budget from wizard:", err);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setCurrentStep(0);
    setBudgetData({});
    setInputValue("");
    onClose();
  }

  // Calculate totals
  const totalBudget = Object.values(budgetData).reduce((sum, val) => sum + val, 0);
  const categoriesSet = Object.keys(budgetData).length;

  const isLastStep = currentStep === totalSteps - 1;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      disableEscapeKeyDown
    >
      <DialogTitle>
        Build Your Budget
        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{ mt: 1 }}
        />
      </DialogTitle>
      <DialogContent dividers>
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {currentStep + 1} of {totalSteps}: {currentQuestion.label}
            </Typography>

            <Box sx={{ mt: 3 }}>
              <TextField
                type="number"
                value={inputValue}
                onChange={(e) => handleAmountChange(e.target.value)}
                onBlur={(e) => commitAmount(currentQuestion.id, e.target.value)}
                placeholder={currentQuestion.placeholder}
                size="medium"
                sx={{ width: 250 }}
                label="Monthly Budget"
                InputProps={{
                  startAdornment: (
                    <Typography variant="h6" sx={{ mr: 1 }}>
                      $
                    </Typography>
                  ),
                }}
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    commitAmount(currentQuestion.id, inputValue);
                    if (!isLastStep) {
                      handleNext();
                    }
                  }
                }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                Leave blank or enter 0 to skip
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Running Summary */}
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Budget Summary
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mb: 1,
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Categories set:
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  {categoriesSet} / {totalSteps}
                </Typography>
              </Box>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mt: 2,
                  pt: 2,
                  borderTop: 1,
                  borderColor: "divider",
                }}
              >
                <Typography variant="h6">Total Monthly Budget:</Typography>
                <Typography variant="h6" color="primary">
                  ${totalBudget.toFixed(2)}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={submitting}>
          Cancel
        </Button>
        {currentStep > 0 && (
          <Button onClick={handleBack} disabled={submitting}>
            Back
          </Button>
        )}
        {!isLastStep ? (
          <Button
            variant="contained"
            onClick={handleNext}
          >
            Next
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={handleFinish}
            disabled={submitting || categoriesSet === 0}
          >
            {submitting ? "Creating Budget..." : "Complete"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
