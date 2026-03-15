import { useState } from "react";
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
    open ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
        <div className="w-full max-w-xl rounded-lg border border-border bg-background shadow-lg">
          <div className="border-b border-border p-4">
            <h3 className="text-lg font-semibold">Build Your Budget</h3>
            <div className="mt-3 h-2 w-full rounded-full bg-muted">
              <div className="h-2 rounded-full bg-primary" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="space-y-4 p-4">
            <div className="rounded-lg border border-border p-4">
              <p className="text-lg font-semibold">
                {currentStep + 1} of {totalSteps}: {currentQuestion.label}
              </p>
              <div className="mt-4 space-y-2">
                <label className="text-sm font-medium">Monthly Budget</label>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold">$</span>
                  <input
                    type="number"
                    value={inputValue}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    onBlur={(e) => commitAmount(currentQuestion.id, e.target.value)}
                    placeholder={currentQuestion.placeholder}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        commitAmount(currentQuestion.id, inputValue);
                        if (!isLastStep) handleNext();
                      }
                    }}
                    className="w-48 rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Leave blank or enter 0 to skip</p>
              </div>
            </div>

            <div className="rounded-lg border border-border p-4">
              <h4 className="text-base font-semibold">Budget Summary</h4>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Categories set:</span>
                  <span className="font-medium">
                    {categoriesSet} / {totalSteps}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-base font-semibold">Total Monthly Budget:</span>
                  <span className="text-base font-semibold text-primary">
                    ${totalBudget.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border p-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-md border border-border px-3 py-2 text-sm"
            >
              Cancel
            </button>
            {currentStep > 0 && (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Back
              </button>
            )}
            {!isLastStep ? (
              <button
                type="button"
                onClick={handleNext}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                disabled={submitting || categoriesSet === 0}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {submitting ? "Creating Budget..." : "Complete"}
              </button>
            )}
          </div>
        </div>
      </div>
    ) : null
  );
}
