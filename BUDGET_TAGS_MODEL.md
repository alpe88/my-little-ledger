# Budget + Tags Model Implementation

## Overview

Successfully migrated from **Subcategories with Budgets** to **Budget + Tags** model.

## What Changed

### Philosophy

**Old Model (Subcategories):**

- Parent categories: Sum of child budgets
- Child categories: Individual budgets
- Rigid: Must set all child budgets upfront

**New Model (Budget + Tags):**

- Parent categories: Monthly budget (editable)
- Child categories: Tags for analytics (no budgets)
- Flexible: Create tags as you categorize transactions

## Implementation Details

### 1. Database (`database.js`)

**Schema:**

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  allocated_amount REAL DEFAULT 0,
  color TEXT,
  parent_id TEXT REFERENCES categories(id),
  exclude_from_budget BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Default Categories:**

- Housing, Utilities, Food & Dining, Transportation, Entertainment
- Shopping, Healthcare, Travel, Savings, Interest & Fees, Other
- **Special:** Credit Card Payment (excluded), Transfer (excluded)

### 2. Frontend Components

**`category-tree-item.tsx`:**

- Parent (level 0): Editable budget field, "Add Tag" button
- Tag (level 1+): Name only (gray chip), no budget field
- Visual: Tags show as gray chips with "Tag" label

**`add-subcategory-dialog.tsx`:**

- Renamed to "Add Tag" dialog
- Removed amount input field
- Only asks for tag name

**`budget.tsx`:**

- Removed `calculateCategoryTotal` logic
- Parents always show editable budget
- Total = sum of parent budgets only

**`budget-wizard.tsx`:**

- Simplified: Only asks for budget amounts per category
- Returns `Record<string, number>` (categoryId → amount)
- No longer creates subcategories

### 3. Backend (`server.js`)

**Analytics Endpoint (`/api/analytics/by-category`):**

- Updated to include spending from both parent AND all child tags
- Query joins parent with all children via `parent_id`
- Calculates spending against parent's `allocated_amount`

```sql
LEFT JOIN categories child ON child.parent_id = parent.id OR child.id = parent.id
LEFT JOIN transactions t ON t.category_id = child.id
WHERE parent.parent_id IS NULL
GROUP BY parent.id
```

### 4. Special Categories

**Excluded from Budget:**

- **Credit Card Payment**: For tracking card payments
- **Transfer**: For moving money between accounts

**Included in Budget:**

- **Interest & Fees**: Tracks against balance for credit card health

### 5. Refunds/Returns

**New Approach:**

- No more "Refund/Return" category
- Refunds/returns categorized to same category as original purchase
- Example: Buy shirt (Shopping -$50), Return shirt (Shopping +$50)
- Net result: Shopping shows $0 spent

## User Workflow

### Setup:

1. Set monthly budgets for each category (e.g., Housing: $2000)
2. Optionally create tags under categories (e.g., Housing → "HOA", "Electricity")

### Transaction Categorization:

1. Categorize transaction to parent (e.g., "Housing")
2. Optionally tag with child (e.g., "HOA")
3. Spending counts toward parent budget

### Analytics:

- Main view: Budget vs actual per category
- Drill-down: See tag breakdown within category
- Example: Housing $1500/$2000 (75%)
  - HOA: $667
  - Electricity: $84
  - Untagged: $749

## Migration Steps Completed

1. ✅ Created database wipe script (kept sources)
2. ✅ Updated `database.js` with new schema and default categories
3. ✅ Updated `category-tree-item.tsx` (parent: budget, child: tag only)
4. ✅ Updated `add-subcategory-dialog.tsx` (removed amount, renamed "Add Tag")
5. ✅ Updated `budget.tsx` (removed sum logic, always editable parent)
6. ✅ Reworked `budget-wizard.tsx` (simplified for Budget + Tags model)
7. ✅ Updated analytics endpoint (parent + all children spending)

## Testing

To test the new system:

1. **Wipe database** (already done):

   ```bash
   cd server && node migrations/wipe-and-reset.js
   ```

2. **Restart server** to seed new categories:

   ```bash
   cd server && npm run dev
   ```

3. **Set up budgets:**

   - Visit Budget page
   - Set monthly budgets for categories
   - Or use Budget Wizard

4. **Import transactions:**

   - Re-import CSV files
   - Categorize to parents
   - Optionally tag with children

5. **View analytics:**
   - Check Dashboard/Trends for budget vs actual
   - Click categories to see tag breakdown (coming soon)

## Next Steps (Future Enhancements)

- **Tag breakdown UI**: Click category in analytics to see tag distribution
- **Smart transaction matching**: Auto-detect refunds and match to original purchase
- **Merchant-based categorization**: Use merchant info for better auto-categorization
- **Budget templates**: Pre-built budget setups for common scenarios

## Benefits

✅ **Simpler**: One budget number per category  
✅ **Flexible**: Create tags as needed, or don't use them at all  
✅ **Clearer**: "Am I over budget?" is one number to check  
✅ **Better analytics**: "What did I spend it on?" with tag drill-down  
✅ **Realistic**: Matches how people actually budget (top-down with optional detail)


