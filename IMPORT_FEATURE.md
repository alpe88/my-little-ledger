# CSV Import Feature

## What's Been Implemented

### Backend

1. **Generic Bank CSV Parser** (`server/parsers/generic-bank.js`)

   - Handles format: `Status,Date,Description,Debit,Credit,Member Name`
   - Automatically detects this format
   - Converts debits to negative amounts (charges)
   - Converts credits to positive amounts (payments/refunds)
   - Captures Member Name in notes field

2. **Sources API** (`server/server.js`)

   - GET `/api/sources` - List all sources
   - POST `/api/sources` - Create new source (bank/card)
   - PUT `/api/sources/:id` - Update source
   - DELETE `/api/sources/:id` - Delete source

   Source fields:

   - `id`: UUID
   - `name`: Unique name (e.g., "Chase Sapphire")
   - `type`: checking | savings | credit_card | other
   - `parser_name`: Optional parser override
   - `created_at`: Timestamp

### Frontend

1. **Source Management** (`website/src`)

   - Types: `types/source.ts`
   - Service: `services/sources.ts`
   - Hook: `hooks/use-sources.ts`

2. **Import Page** (`website/src/routes/import.tsx`)
   - Select existing source or create new one
   - Upload CSV file
   - Automatic format detection
   - Success/error feedback
   - Link to view imported transactions

## How to Use

1. **Go to Import page** (`/import`)

2. **Create a Source** (one-time setup)

   - Click "New Source"
   - Enter name: e.g., "Citi Credit Card"
   - Select type: "Credit Card"
   - Click "Create"

3. **Upload CSV**

   - Select your source from dropdown
   - Click "Upload CSV File"
   - Choose your downloaded CSV
   - Wait for import confirmation

4. **View & Categorize Transactions**
   - Go to Transactions page
   - All imported transactions will have `source` field set
   - Categorize each transaction using the category dropdown

## Completed Features ✓

1. **Source Management**

   - Create sources (bank accounts, credit cards)
   - Select from existing sources
   - Sources shown on transactions page

2. **CSV Import**

   - Upload CSV files
   - Automatic format detection
   - Proper type assignment (debit/credit)
   - Member name captured in notes

3. **Transaction Display**
   - Source column shows which account/card
   - Categorize imported transactions
   - View uncategorized transactions

## Next Steps (Future Enhancements)

1. **Bulk Categorization**

   - After import, show preview table
   - Allow assigning categories before saving
   - Remember patterns (e.g., "TRADER JOE" → Groceries)

2. **Duplicate Detection**

   - Check for existing transactions by date + amount + description
   - Prompt user before importing duplicates

3. **Auto-categorization Rules**

   - Create rules: "Description contains 'AMAZON' → Online Shopping"
   - Save rules per source
   - Apply automatically on import

4. **Source-specific Parsers**
   - Associate parser with source
   - Handle quirks of specific institutions

## Testing Your CSV

Your CSV format is supported! The parser will:

- Read debits as expenses (negative)
- Read credits as income/payments (positive)
- Store Member Name in notes
- Parse MM/DD/YYYY dates correctly

Example transaction from your CSV:

```
Cleared,10/21/2025,"TRADER JOE S #130 SEATTLE WA",42.32,,ALEKSANDAR PETROVIC
```

Will become:

- Date: `2025-10-21`
- Description: `TRADER JOE S #130 SEATTLE WA`
- Amount: `-42.32` (negative = expense)
- Notes: `Member: ALEKSANDAR PETROVIC`
- Source: (your selected source ID)
