# Transaction Rules (Auto-Categorization)

## Overview

Transaction rules automatically categorize your imported transactions based on description patterns. This saves you from manually categorizing recurring transactions.

## How It Works

### Rule Matching

Rules match against transaction descriptions using three modes:

1. **Contains** (Most common)

   - Pattern: `TRADER JOE`
   - Matches: `TRADER JOE S #130 SEATTLE WA`
   - Use for: Merchants with varying locations/formats

2. **Starts With**

   - Pattern: `AMAZON`
   - Matches: `AMAZON RETA* NU8XY0172`, `AMAZON.COM`, etc.
   - Use for: Common prefixes

3. **Exact Match**
   - Pattern: `Netflix`
   - Matches: Only exactly `Netflix`
   - Use for: Precise, consistent descriptions

**Note**: All matching is case-insensitive.

### Priority System

- Higher priority rules are checked first
- Default priority: 0
- Example: Priority 10 rule checked before Priority 0 rule
- Use priorities to handle overlapping patterns

### Source-Specific Rules

- Apply rules to specific bank accounts/cards
- Or leave blank to apply to all sources
- Example: "COSTCO" → Groceries (only for Costco Card)

## Features

### 1. Create Rules

**Path**: `/rules` → "New Rule" button

Fields:

- **Pattern**: Text to match (e.g., "TRADER JOE")
- **Match Type**: contains | starts_with | exact
- **Category**: Which category to assign
- **Source**: (Optional) Specific bank/card
- **Priority**: (Optional) Rule precedence (default: 0)

### 2. Apply Rules

Click "Apply Rules to Uncategorized" to:

- Find all uncategorized transactions
- Match them against your rules
- Auto-assign categories

**Result**: "Categorized X of Y uncategorized transactions"

### 3. Manage Rules

- View all rules in table
- See pattern, match type, category, source
- Delete rules with trash icon

## Example Rules

Based on your CSV, here are suggested rules:

```
Pattern: "TRADER JOE"
Match Type: Contains
Category: Groceries
Source: All

Pattern: "AMAZON"
Match Type: Starts With
Category: Shopping
Source: All

Pattern: "MADRONA GROCERY"
Match Type: Contains
Category: Groceries
Source: All

Pattern: "M2M MART"
Match Type: Contains
Category: Groceries
Source: All

Pattern: "ASTOUND"
Match Type: Contains
Category: Utilities → Internet
Source: All

Pattern: "PAYMENT THANK YOU"
Match Type: Contains
Category: (Skip - these are payments, not expenses)
Source: All

Pattern: "INTEREST CHARGED"
Match Type: Contains
Category: Other
Source: Citi Card (Costco)

Pattern: "as.Saily"
Match Type: Starts With
Category: Utilities → Phone
Source: All

Pattern: "Prime Video"
Match Type: Contains
Category: Entertainment
Source: All

Pattern: "Hulu"
Match Type: Exact
Category: Entertainment
Source: All
```

## Best Practices

1. **Start broad, get specific**

   - Use "contains" for most rules
   - Add "starts_with" for common prefixes
   - Reserve "exact" for very consistent transactions

2. **Use priorities for conflicts**

   - If "AMAZON FRESH" needs different category than "AMAZON"
   - Make "AMAZON FRESH" priority 10
   - Make "AMAZON" priority 0

3. **Test incrementally**

   - Create a few rules
   - Click "Apply Rules"
   - Check results on Transactions page
   - Adjust patterns as needed

4. **Source-specific when needed**
   - Most rules can apply to all sources
   - Use source filter for card-specific merchants
   - Example: Costco gas only on Costco card

## API Endpoints

- `GET /api/rules` - List all rules
- `POST /api/rules` - Create rule
- `PUT /api/rules/:id` - Update rule
- `DELETE /api/rules/:id` - Delete rule
- `POST /api/rules/apply` - Apply rules to uncategorized
- `POST /api/rules/suggest` - Get category suggestion for description

## Future Enhancements

1. **Auto-suggest rules**

   - After manually categorizing, suggest creating a rule
   - "Create rule for 'TRADER JOE'?"

2. **Learn from history**

   - Analyze patterns in categorized transactions
   - Suggest new rules automatically

3. **Bulk operations**

   - Import/export rules
   - Share rule sets

4. **Smart matching**
   - Fuzzy matching for typos
   - ML-based categorization


