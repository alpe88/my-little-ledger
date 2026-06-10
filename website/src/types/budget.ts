export interface BudgetCategory {
  id: string;
  name: string;
  allocated_amount: number;
  color?: string;
  parent_id?: string | null;
  is_transfer?: boolean; // True for transfer categories like "Credit Card Payment"
  exclude_from_budget?: boolean;
  subcategories?: BudgetCategory[];
  level?: number; // 0 = parent, 1+ = child depth
  created_at?: string;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  category_id?: string | null;
  source: string;
  type: "debit" | "credit"; // debit = money in, credit = money out
  transfer_linked_transaction_id?: string | null; // ID of linked transfer transaction
  notes?: string | null;
  imported?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Budget {
  id: string;
  month: string; // YYYY-MM format
  categories: BudgetAllocation[];
}

export interface BudgetAllocation {
  category_id: string;
  allocated_amount: number;
  spent_amount: number;
}

export interface CashFlowSummary {
  total_debits: number; // Money in (income)
  total_credits: number; // Money out (expenses)
  net_flow: number; // Difference
}

export interface CategorySpending {
  category_id: string;
  category_name: string;
  allocated: number;
  spent: number;
  remaining: number;
  percentage_used: number;
}

export interface ColumnMapping {
  id: string;
  source_id: string;
  name?: string;
  date_column: string;
  description_column: string;
  amount_format: "single" | "split";
  amount_column?: string;
  debit_column?: string;
  credit_column?: string;
  date_format: string;
  reverse_sign?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CSVPreview {
  headers: string[];
  previewRows: string[][];
  totalRows: number;
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  created_at?: string;
}

// Helper: Build hierarchical category tree from flat list
export function buildCategoryHierarchy(
  flatCategories: BudgetCategory[]
): BudgetCategory[] {
  const map = new Map<string, BudgetCategory>();
  const roots: BudgetCategory[] = [];

  // First pass: create map with empty subcategories
  flatCategories.forEach((cat) => {
    map.set(cat.id, { ...cat, subcategories: [], level: 0 });
  });

  // Second pass: build tree structure
  flatCategories.forEach((cat) => {
    const node = map.get(cat.id)!;
    if (cat.parent_id) {
      const parent = map.get(cat.parent_id);
      if (parent) {
        node.level = (parent.level || 0) + 1;
        parent.subcategories!.push(node);
      } else {
        // Parent doesn't exist, treat as root
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  return roots;
}

// Helper: Flatten hierarchical categories to list (for dropdowns, etc.)
export function flattenCategories(
  categories: BudgetCategory[],
  level: number = 0
): BudgetCategory[] {
  const flat: BudgetCategory[] = [];

  categories.forEach((cat) => {
    flat.push({ ...cat, level, subcategories: undefined });
    if (cat.subcategories && cat.subcategories.length > 0) {
      flat.push(...flattenCategories(cat.subcategories, level + 1));
    }
  });

  return flat;
}

// Helper: Get full category path (e.g., "Housing > Mortgage")
export function getCategoryPath(
  categoryId: string,
  allCategories: BudgetCategory[]
): string {
  const category = allCategories.find((c) => c.id === categoryId);
  if (!category) return "Unknown";

  if (!category.parent_id) return category.name;

  const parent = allCategories.find((c) => c.id === category.parent_id);
  return parent ? `${parent.name} > ${category.name}` : category.name;
}

// Helper: Calculate total for parent category (sum of subcategories)
export function calculateCategoryTotal(category: BudgetCategory): number {
  if (!category.subcategories || category.subcategories.length === 0) {
    return category.allocated_amount;
  }
  return category.subcategories.reduce(
    (sum, sub) => sum + calculateCategoryTotal(sub),
    0
  );
}
