import { useState } from "react";
import type { BudgetCategory } from "../types/budget";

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
    <div className="space-y-2">
      <div
        className="space-y-2 rounded-md p-2 hover:bg-muted/60"
        style={{
          marginLeft: level > 0 ? 16 : 0,
          paddingLeft: level * 8,
          borderLeft: level > 0 ? "2px solid hsl(var(--border))" : "none",
        }}
      >
        <div className="flex items-center gap-2">
          {hasSubcategories ? (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="h-7 w-7 rounded border border-border text-xs"
            >
              {expanded ? "▾" : "▸"}
            </button>
          ) : (
            <div className="h-7 w-7" />
          )}

          <div className="flex flex-1 items-center gap-2">
            <span
              className="rounded-full px-3 py-1 text-xs text-white"
              style={{
                backgroundColor: isTag ? "#9E9E9E" : category.color || "#757575",
                fontWeight: isParent ? 700 : 500,
              }}
            >
              {category.name}
            </span>
            {isParent && hasSubcategories && (
              <span className="rounded-full border border-border px-2 py-0.5 text-xs">
                {category.subcategories?.length} tags
              </span>
            )}
            {isTag && (
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px]">
                Tag
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isParent && (
              <button
                type="button"
                onClick={() => onAddSubcategory(category.id)}
                className="rounded-md border border-border px-2 py-1 text-xs"
              >
                + Add Tag
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(category.id)}
              className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-600"
            >
              Delete
            </button>
          </div>
        </div>

        {isParent && (
          <div className="ml-9 w-full">
            <label className="text-xs text-muted-foreground">Monthly budget</label>
            <div className="mt-1 flex w-52 items-center rounded-md border border-border px-2">
              <span className="text-sm text-muted-foreground">$</span>
              <input
                type="number"
                value={displayValue}
                onChange={handleAmountChange}
                onBlur={handleAmountBlur}
                className="w-full bg-transparent px-2 py-1.5 text-sm outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {hasSubcategories && expanded && (
        <div>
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
        </div>
      )}
    </div>
  );
}

