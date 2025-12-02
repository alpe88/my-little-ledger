# 🧙‍♂️ Budget Wizard - Questionnaire-Based Budget Builder

## ✅ Implemented

A guided, questionnaire-style flow that helps users build their budget from the bottom-up by asking about specific expenses rather than high-level category totals.

## 🎯 Problem Solved

**Old Approach** (Top-Down):

- "What's your housing budget?"
- User: "Uh... $5000?" 😕

**New Approach** (Bottom-Up):

- "What's your monthly mortgage?" → $1,234
- "Do you have HOA fees?" → $456
- "Home insurance?" → $234
- **Result**: Housing = $1,924 (calculated automatically!)

## 🚀 Features

### 1. Questionnaire Flow

- **20+ pre-built questions** covering common expenses
- Questions organized by category (Housing, Utilities, Transportation, etc.)
- Progress bar showing completion
- Can skip optional expenses

### 2. Smart Categorization

- Automatically creates **subcategories** for each expense
- Parent categories show **sum of subcategories**
- Example:
  ```
  Housing ($1,924 total) ← calculated
    ├─ Mortgage: $1,234
    ├─ HOA Fees: $456
    └─ Home Insurance: $234
  ```

### 3. Running Summary

- Shows totals by category as you go
- Grand total updates in real-time
- Visual chips for each category

### 4. Auto-Launch

- Wizard automatically opens on first visit (if no budget exists)
- Can be launched anytime via "Build Budget Wizard" button

## 📋 Questions Included

### Housing (4 questions)

1. Monthly mortgage or rent payment
2. HOA fees (optional)
3. Home/renters insurance
4. Property tax (optional)

### Utilities (5 questions)

1. Electric bill
2. Gas/heating (optional)
3. Water (optional)
4. Internet service
5. Cell phone bill

### Transportation (3 questions)

1. Car payment/lease (optional)
2. Car insurance
3. Gas/fuel

### Groceries (1 question)

1. Average monthly grocery spending

### Entertainment (1 question)

1. Streaming services (optional)

### Dining (1 question)

1. Eating out/restaurants

## 🎨 UI Flow

### Step 1: Question Display

```
┌─────────────────────────────────────────┐
│ Build Your Budget                       │
│ Answer questions about your expenses... │
├─────────────────────────────────────────┤
│ [Progress Bar: 35%]                     │
├─────────────────────────────────────────┤
│                                         │
│ What's your monthly electric bill?     │
│ Category: Utilities → Electricity       │
│                                         │
│ $ [___150___]  ☐ Skip (don't have)     │
│                                         │
├─────────────────────────────────────────┤
│ Budget Summary So Far                   │
│ Housing: $1,924  Utilities: $150        │
│ Total Monthly Budget: $2,074            │
│ 8 expenses entered                      │
└─────────────────────────────────────────┘
  [Cancel]          [Back] [Skip] [Next]
```

### Step 2: Review & Create

```
Last question shows:
[Create Budget ($2,850)]
```

### Step 3: Result

Budget created with all subcategories automatically set up!

## 💻 How It Works

### User Flow

1. User visits `/budget` page
2. If no budget exists, wizard auto-opens
3. User answers questions (can skip optional ones)
4. Running total updates after each question
5. Click "Create Budget" at the end
6. All subcategories are created in database
7. User lands on budget page with populated tree

### Technical Flow

```typescript
// 1. User enters amount
handleAmountChange("utilities-electric", "150")

// 2. Stored in wizard state
answers.set("utilities-electric", 150)

// 3. On completion
handleWizardComplete([
  {
    categoryId: "utilities",
    subcategoryId: "utilities-electric",
    subcategoryName: "Electricity",
    amount: 150
  },
  ...
])

// 4. Creates subcategories
await createCategory({
  id: "utilities-electric",
  name: "Electricity",
  allocated_amount: 150,
  parent_id: "utilities"
})

// 5. Parent totals auto-calculate
Utilities = sum(Electric $150 + Water $50 + ...) = $450
```

## 🎯 Benefits

### For New Users

- **No guessing**: People know their actual bills
- **Guided process**: Step-by-step, not overwhelming
- **Education**: Learns what goes into a budget
- **Detailed from start**: Creates proper structure automatically

### For Budget Accuracy

- **Bottom-up = More accurate**: Based on real expenses, not estimates
- **Specific categorization**: Ready for transaction matching
- **Easy adjustments**: Can edit individual expenses later

### For Transaction Matching

When CSV is imported:

```
Transaction: "Electric Company - $152.34"
Can match to: Utilities → Electricity ($150 budget)
```

## 🛠️ Customization

### Adding New Questions

Edit `EXPENSE_QUESTIONS` in `budget-wizard.tsx`:

```typescript
{
  id: "healthcare-prescriptions",
  categoryId: "healthcare",
  categoryName: "Healthcare",
  question: "Monthly prescription costs?",
  subcategoryName: "Prescriptions",
  optional: true,
}
```

### Modifying Flow

- **Skip questions**: Set `optional: true`
- **Required questions**: Set `optional: false` (default)
- **Placeholders**: Add `placeholder: "120"` to show examples
- **Reorder**: Move questions in array

## 📊 Example Budget Created

After completing wizard:

```
Total Monthly Budget: $2,850

Housing ($1,924)
  ├─ Mortgage: $1,234
  ├─ HOA Fees: $456
  └─ Home Insurance: $234

Utilities ($450)
  ├─ Electricity: $150
  ├─ Water: $50
  ├─ Internet: $100
  └─ Phone: $150

Transportation ($376)
  ├─ Car Insurance: $120
  └─ Gas: $256

Groceries ($500)
  └─ Groceries: $500

Entertainment ($30)
  └─ Streaming Services: $30

Dining ($300)
  └─ Dining Out: $300
```

## 🔄 Integration with Existing Features

### Works With:

- ✅ Subcategories system
- ✅ Tree view budget page
- ✅ Transaction categorization
- ✅ Analytics/trends (groups by parent)

### Future Enhancement Ideas:

1. **Save templates**: Reuse for different scenarios
2. **Household size questions**: Adjust defaults based on family size
3. **Income-based suggestions**: "Most people spend X% on housing"
4. **Seasonal adjustments**: Different amounts for winter/summer utilities
5. **Custom questions**: Let users add their own expense types
6. **Edit mode**: Re-open wizard to adjust multiple expenses at once

## 🚀 Testing

### Try It Out

```bash
# Start the app
cd website && npm run dev

# Go to: http://localhost:5173/budget

# If you have no budget:
- Wizard opens automatically

# If you have a budget:
- Click "Build Budget Wizard" button
```

### Test Scenarios

1. **Complete all questions** → See full budget created
2. **Skip optional questions** → Only required expenses saved
3. **Use Back button** → Can change previous answers
4. **Cancel wizard** → No changes saved
5. **Run wizard again** → Adds to existing budget

## 📁 Files

### New Files

- `website/src/components/budget-wizard.tsx` - Wizard component

### Modified Files

- `website/src/routes/budget.tsx` - Integrated wizard

## ✅ Ready to Use!

The wizard is **fully functional** and ready to help users build their budgets the smart way - from actual expenses, not guesstimates! 🎉

### Next Steps for Users

1. Launch wizard
2. Answer questions about your real expenses
3. Get a detailed, accurate budget instantly
4. Import transactions and start tracking!


