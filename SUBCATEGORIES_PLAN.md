# Subcategories Implementation Plan

## Database Schema Changes

### 1. Add `parent_id` to categories table

```sql
ALTER TABLE categories ADD COLUMN parent_id TEXT REFERENCES categories(id);
CREATE INDEX idx_categories_parent ON categories(parent_id);
```

**Structure**:

- Parent categories: `parent_id = NULL`
- Subcategories: `parent_id = <parent_category_id>`

**Example**:

```
Housing (parent_id: NULL)
  ├─ Mortgage (parent_id: 'housing')
  ├─ HOA Fees (parent_id: 'housing')
  └─ Home Insurance (parent_id: 'housing')

Utilities (parent_id: NULL)
  ├─ Electricity (parent_id: 'utilities')
  ├─ Water (parent_id: 'utilities')
  ├─ Internet (parent_id: 'utilities')
  └─ Phone (parent_id: 'utilities')
```

## TypeScript Interface Updates

```typescript
export interface BudgetCategory {
  id: string;
  name: string;
  allocated_amount: number;
  color?: string;
  parent_id?: string | null; // NEW
  subcategories?: BudgetCategory[]; // NEW (for nested display)
  level?: number; // NEW (0 = parent, 1 = child)
}
```

## API Changes

### GET /api/categories

**Options**:

1. **Flat list** (current): `?flat=true`
2. **Hierarchical** (default): Returns nested structure

**Response (hierarchical)**:

```json
[
  {
    "id": "housing",
    "name": "Housing",
    "allocated_amount": 2000,
    "color": "#1976d2",
    "parent_id": null,
    "subcategories": [
      {
        "id": "housing-mortgage",
        "name": "Mortgage",
        "allocated_amount": 1500,
        "parent_id": "housing"
      },
      {
        "id": "housing-hoa",
        "name": "HOA Fees",
        "allocated_amount": 300,
        "parent_id": "housing"
      }
    ]
  }
]
```

### POST /api/categories

**Request body**:

```json
{
  "name": "Mortgage",
  "allocated_amount": 1500,
  "parent_id": "housing" // Optional
}
```

## UI Design

### Budget Page (`/budget`)

#### Current View:

```
Housing              $2,000
Utilities            $200
Groceries            $500
```

#### New View (Collapsible):

```
▼ Housing            $2,000 total
  ├─ Mortgage        $1,500
  ├─ HOA Fees        $300
  └─ Home Insurance  $200

▼ Utilities          $450 total
  ├─ Electricity     $150
  ├─ Water           $50
  ├─ Internet        $100
  └─ Phone           $150

▶ Groceries          $500
```

**Features**:

- Expand/collapse parent categories
- Parent totals = sum of subcategories
- Visual indentation for subcategories
- Add subcategory button on parent categories
- Edit/delete for both levels

### Transactions Page (`/transactions`)

**Category Dropdown**:

```
Select Category
─────────────────
Housing
  → Mortgage
  → HOA Fees
  → Home Insurance
─────────────────
Utilities
  → Electricity
  → Water
  → Internet
  → Phone
─────────────────
Groceries
```

**Table Display**:

```
Date       Description        Category            Amount
────────────────────────────────────────────────────────
2024-01-15 Mortgage Payment   Housing > Mortgage  $1,500
2024-01-10 Electric Bill      Utilities > Electric  $150
```

### Trends Page (`/trends`)

**Option 1: Grouped by Parent**

```
Housing - $2,000 allocated / $1,950 spent (97%)
  Mortgage: $1,500 / $1,500 (100%)
  HOA Fees: $300 / $300 (100%)
  Home Insurance: $200 / $150 (75%)
```

**Option 2: Toggle View**

- [x] Show parent totals
- [ ] Show subcategory details

## Implementation Steps

### Phase 1: Database Migration

1. ✅ Add `parent_id` column to categories table
2. ✅ Create migration script
3. ✅ Add index for parent_id

### Phase 2: Backend API

1. ✅ Update category model to include parent_id
2. ✅ Add hierarchical query helper
3. ✅ Update GET /api/categories with ?flat=true option
4. ✅ Update POST/PUT to handle parent_id
5. ✅ Update analytics to aggregate by parent + subcategories

### Phase 3: Frontend Types & Services

1. ✅ Update BudgetCategory interface
2. ✅ Add helper functions (buildHierarchy, flattenCategories)
3. ✅ Update category service

### Phase 4: UI Components

1. ✅ Create collapsible category tree component
2. ✅ Update budget page with nested display
3. ✅ Update transaction dropdown with indented options
4. ✅ Update trends to show hierarchical data

### Phase 5: Data Migration

1. ✅ Script to convert existing categories (optional)
2. ✅ Add common subcategories to defaults

## Data Considerations

### Budget Allocation Logic

**Option A: Independent**

- Parent and children can each have their own allocations
- Parent total is informational only

**Option B: Roll-up (Recommended)**

- Only subcategories have allocations
- Parent shows sum of subcategories
- Editing parent distributes changes proportionally

### Transaction Categorization

- Transactions always reference the **most specific category** (subcategory if exists)
- Display shows breadcrumb: "Housing > Mortgage"

### Analytics

- Default: Group by parent, show subcategory breakdown
- Toggle to show only parent totals vs detailed view

## Migration Strategy

### Backward Compatibility

Existing categories without `parent_id` remain top-level:

```sql
-- All existing categories
UPDATE categories SET parent_id = NULL WHERE parent_id IS NULL;
```

### Suggested Default Subcategories

```javascript
const subcategoryMap = {
  housing: ["Mortgage", "Rent", "HOA Fees", "Home Insurance", "Property Tax"],
  utilities: ["Electricity", "Water", "Gas", "Internet", "Phone"],
  groceries: ["Supermarket", "Farmers Market", "Online Grocery"],
  transportation: [
    "Gas",
    "Car Insurance",
    "Maintenance",
    "Public Transit",
    "Parking",
  ],
  entertainment: ["Streaming Services", "Movies", "Concerts", "Hobbies"],
  dining: ["Restaurants", "Fast Food", "Coffee Shops", "Delivery"],
};
```

## Code Helpers

### Build Hierarchy

```typescript
function buildCategoryHierarchy(
  flatCategories: BudgetCategory[]
): BudgetCategory[] {
  const map = new Map<string, BudgetCategory>();
  const roots: BudgetCategory[] = [];

  // First pass: create map
  flatCategories.forEach((cat) => {
    map.set(cat.id, { ...cat, subcategories: [] });
  });

  // Second pass: build tree
  flatCategories.forEach((cat) => {
    const node = map.get(cat.id)!;
    if (cat.parent_id) {
      const parent = map.get(cat.parent_id);
      if (parent) {
        parent.subcategories!.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  return roots;
}
```

### Flatten Hierarchy

```typescript
function flattenCategories(categories: BudgetCategory[]): BudgetCategory[] {
  const flat: BudgetCategory[] = [];

  function traverse(cat: BudgetCategory, level: number = 0) {
    flat.push({ ...cat, level, subcategories: undefined });
    if (cat.subcategories) {
      cat.subcategories.forEach((sub) => traverse(sub, level + 1));
    }
  }

  categories.forEach((cat) => traverse(cat));
  return flat;
}
```

## Next Steps

1. Review and approve this design
2. Start with Phase 1 (database migration)
3. Implement backend changes
4. Update frontend incrementally


