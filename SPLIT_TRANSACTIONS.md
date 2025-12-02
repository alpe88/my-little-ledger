# Split Transactions Feature

## Overview

Split Transactions allow you to divide a single transaction across multiple budget categories. This is perfect for:

- **Transfers to spouse**: $1000 transfer → Property Tax ($300) + Groceries ($400) + Utilities ($200) + Other ($100)
- **Multi-category purchases**: Target run → Groceries ($50) + Household ($30) + Clothing ($20)
- **Shared bills**: Utility bill → Electric ($150) + Water ($50) + Internet ($80)

## Implementation

### Database Schema

```sql
CREATE TABLE transaction_splits (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id),
  amount REAL NOT NULL,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_transaction_splits_transaction ON transaction_splits(transaction_id);
CREATE INDEX idx_transaction_splits_category ON transaction_splits(category_id);
```

### Backend API Endpoints

**GET `/api/transactions/:transactionId/splits`**

- Returns all splits for a transaction
- Includes category name and color

**POST `/api/transactions/:transactionId/splits`**

- Creates/updates splits for a transaction
- Body: `{ splits: [{ category_id, amount, notes? }, ...] }`
- Validates: Sum of splits must equal transaction amount (±$0.01 tolerance)
- Auto-clears transaction's `category_id` when split

**DELETE `/api/transactions/:transactionId/splits`**

- Removes all splits from a transaction
- Makes it a regular single-category transaction again

**DELETE `/api/splits/:splitId`**

- Deletes a specific split

### Analytics Integration

Updated `/api/analytics/by-category` to include split amounts:

```sql
-- Budget + Tags model: Include spending from:
-- 1. Transactions directly categorized to parent or children
-- 2. Split transactions allocated to parent or children

SELECT
  parent.id as category_id,
  parent.name as category_name,
  parent.allocated_amount as allocated,
  COALESCE(SUM(ABS(CASE WHEN t.type = 'credit' THEN t.amount ELSE 0 END)), 0)
  + COALESCE((SELECT SUM(ABS(s.amount))
              FROM transaction_splits s
              WHERE s.category_id = parent.id OR sc.parent_id = parent.id
                AND s.amount < 0), 0) as spent
FROM categories parent
...
```

### Frontend Components

**SplitTransactionDialog** (`split-transaction-dialog.tsx`):

- Shows transaction amount and running split total
- Validates: Split total must equal transaction amount
- Dynamic split entry: Add/remove splits as needed
- Auto-fills remaining amount for new splits
- Dropdown for category selection (includes tags)
- Optional notes per split

**Transactions Page** (`transactions.tsx`):

- Added "Split" button column
- Clicking "Split" opens dialog for that transaction
- After saving, transaction refreshes (no category)

**useSplits Hook**:

- `fetchSplits(transactionId)`: Get splits for a transaction
- `saveSplits(transactionId, request)`: Create/update splits
- `removeSplits(transactionId)`: Delete all splits

## User Workflow

### Example: Paycheck to Spouse ($1000)

1. **Import Transaction**:

   ```
   Date: 2025-01-15
   Description: "Transfer to Wife - Paycheck allocation"
   Amount: -$1000
   Category: (uncategorized)
   ```

2. **Click "Split" Button**:

   - Dialog opens showing $1000 transaction
   - Start with one empty split

3. **Add Splits**:

   ```
   Split #1: Property Tax → -$300 (notes: "Monthly allocation")
   Split #2: Groceries → -$400
   Split #3: Utilities → -$200
   Split #4: Other → -$100
   ```

   - Running total shows: $1000/$1000 ✅
   - "Save Splits" button enables

4. **Save**:
   - Transaction now has 4 splits
   - Transaction `category_id` = NULL
   - Analytics shows:
     - Property Tax: $300 spent
     - Groceries: $400 spent
     - Utilities: $200 spent
     - Other: $100 spent

### Editing Splits

To edit splits on an existing transaction:

1. Click "Split" button again
2. Dialog loads with existing splits
3. Modify amounts/categories
4. Save to update

To remove splits:

- Delete all splits → Transaction becomes regular (assign to single category)

## Benefits

✅ **Accurate budgeting**: Each dollar allocated to the correct category  
✅ **Flexible**: Split any transaction, any time  
✅ **Transparent**: See exactly where money went  
✅ **Simple**: One transaction → Multiple categories  
✅ **Validated**: Enforces sum = transaction amount

## Technical Details

### Validation

- **Sum Check**: `SUM(splits.amount) === transaction.amount` (±$0.01 tolerance)
- **Category Check**: All splits must have a valid `category_id`
- **Atomicity**: Splits are saved/deleted in a database transaction

### Transaction Behavior

When a transaction has splits:

- `transactions.category_id` = `NULL`
- Categorization comes from `transaction_splits` table
- Analytics queries join both tables

### Integration with Budget + Tags

Splits work seamlessly with the Budget + Tags model:

- Split to a **parent category** → Counts toward parent budget
- Split to a **tag** → Counts toward parent budget (tagged for analytics)
- Mix and match: Some splits to parents, some to tags

Example:

```
Transaction: $500 Costco Run (Split)
  → Groceries (parent): -$300
  → Shopping > Household (tag): -$100
  → Entertainment > Streaming (tag): -$100

Budget Impact:
  - Groceries: $300 spent (general groceries)
  - Shopping: $100 spent (tagged as Household)
  - Entertainment: $100 spent (tagged as Streaming)
```

## Future Enhancements

- **Split Templates**: Save common split patterns (e.g., "Paycheck to Spouse")
- **Auto-split**: Detect recurring patterns and suggest splits
- **Percentage-based**: Split by % instead of fixed amounts
- **Visual Split View**: Show split breakdown in transaction list
- **Split History**: Track split changes over time

## Testing

To test the feature:

1. **Restart servers** (to apply database schema):

   ```bash
   # Server
   cd server && npm run dev

   # Frontend
   cd website && npm run dev
   ```

2. **Import a transaction** (or use existing)

3. **Click "Split" button** on any transaction

4. **Add splits** that sum to transaction amount

5. **Save and verify**:

   - Check transactions page (transaction now uncategorized)
   - Check budget/analytics (spending appears in split categories)
   - Click "Split" again to view/edit splits

6. **Test validation**:
   - Try saving with wrong total → Error
   - Try saving without category → Error
   - Try with 1 cent difference → Should work (tolerance)

## Migration

No migration needed! The `transaction_splits` table is created automatically via `CREATE TABLE IF NOT EXISTS`. Existing transactions continue to work as single-category transactions.

To start using splits:

1. Restart server (schema applied)
2. Go to transactions page
3. Click "Split" on any transaction
4. Done!

