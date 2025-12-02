# Transfer System & Account Balance Tracking

## Overview

The My Little Ledger now includes a comprehensive multi-account system with transfer support, designed to solve the "credit card payment double-counting" problem. This system allows you to:

- Track balances across multiple accounts (checking, savings, credit cards)
- Link transactions between accounts as transfers (e.g., credit card payments)
- Calculate net worth (assets - liabilities)
- Avoid double-counting when payments move between your accounts

## Key Concepts

### 1. Account Types

Each source (bank account) has an **account type**:

- **Asset**: Money you have (checking, savings, investment accounts)
- **Liability**: Money you owe (credit cards, loans)

**Net Worth** = Total Assets - Total Liabilities

### 2. Transfer Categories

The system creates a special category called **"Credit Card Payment"** with an `is_transfer` flag. Transactions in transfer categories:

- Represent money moving between your accounts
- Are **excluded from account balance calculations** when linked
- Should be linked to the corresponding transaction in the other account

### 3. Transfer Linking

When you pay your credit card from your checking account:

1. **Credit Card** side: Shows a **debit** (positive) for the payment received
2. **Checking Account** side: Shows a **credit** (negative) for the payment made

These two transactions should be **linked as a transfer**. When linked:

- Both transactions show a "Linked" badge in the UI
- Both are excluded from balance calculations to avoid double-counting
- Only the actual spending on the credit card affects your net worth

## How It Works

### Account Balances

**Current Balance** = Starting Balance + Sum(All Unlinked Transactions)

Transactions with `transfer_linked_transaction_id` are **excluded** from the sum to avoid counting the same money twice.

### Example Scenario

Let's say you have:

- Checking account with $5,000
- Credit card with -$1,000 balance (you owe $1,000)

You make a $500 credit card payment:

**Without Transfer Linking** (❌ Wrong):

- Checking: $5,000 - $500 = $4,500
- Credit Card: -$1,000 + $500 = -$500
- **Net Worth**: $4,500 - $500 = **$4,000** ✅ Correct!

But your transactions show:

- Credit card payment categorized as "expense" = -$500 spent
- This makes it look like you spent $500 when you really just moved money

**With Transfer Linking** (✅ Correct):

- Payment transaction on checking account
- Payment transaction on credit card
- Both linked as transfer → both excluded from balance calculation
- Your "spending" only shows actual purchases on the credit card
- **Net Worth**: Still $4,000, but budget tracking is accurate

## How to Use

### Step 1: Set Up Your Accounts

1. Go to **Accounts** page
2. Click edit (pencil icon) on each account
3. Set the **starting balance** and **starting balance date**
   - This is your account balance on the date you start importing transactions
   - Transactions before this date won't affect the calculated balance

### Step 2: Import Transactions

1. Go to **Import** page
2. Upload CSV files from your banks
3. Use column mapping to correctly import transactions

### Step 3: Categorize Transactions

1. Go to **Transactions** page
2. Categorize each transaction
3. For credit card payments:
   - Select **"Credit Card Payment"** category
   - Note: Currently automatic linking is not implemented yet

### Step 4: Link Transfers (Future Enhancement)

When you have matching credit card payment transactions:

**API Endpoint** (for future UI implementation):

```
POST /api/transactions/:id/link-transfer
{
  "linkedTransactionId": "uuid-of-matching-transaction"
}
```

**To Unlink**:

```
DELETE /api/transactions/:id/unlink-transfer
```

## Using the Transfer Linking UI

### Step 1: Navigate to Transfers Page

1. Click **Transfers** in the main navigation
2. You'll see all unlinked "Credit Card Payment" transactions

### Step 2: Find Matching Transactions

1. Click on any transaction to expand it
2. The system automatically searches for potential matches based on:
   - Similar amount (±5% variance)
   - Similar date (±7 days)
   - Different account
   - Opposite transaction type (debit vs credit)

### Step 3: Review Suggested Matches

Each suggested match shows:

- **Confidence Score** (0-100%): How likely this is the correct match
  - 80-100%: High confidence (green)
  - 60-79%: Medium confidence (yellow)
  - <60%: Low confidence (red)
- **Amount Difference**: How close the amounts are
- **Date Difference**: Number of days between transactions

### Step 4: Link Transactions

1. Click **Link** button on the best matching transaction
2. Review the confirmation dialog showing both transactions
3. Click **Confirm Link**
4. Both transactions are now linked and excluded from balance calculations!

### How the Smart Detection Works

The matching algorithm scores each potential match based on:

- **Amount Match** (-2 points per 1% difference)
- **Date Proximity** (-5 points per day apart)
- **Transaction Type** (+10 points for opposite types)
- **Category** (+15 points if either is "Credit Card Payment")

Higher scores = better matches!

## Current Capabilities

✅ **Smart Transfer Detection**: Automatically suggest matching transactions  
✅ **Transfer Linking UI**: Click-based interface to link transactions  
✅ **Confidence Scoring**: Visual indicators for match quality  
✅ **Real-time Balance Updates**: Linked transfers excluded from calculations  
✅ **Transfer Status**: See which transactions are linked in Transactions page

## Planned Enhancements

### Future Features:

- **Transfer History View**: Dedicated page to see all linked transfers
- **Bulk Linking**: Link multiple transfers at once
- **Import-Time Linking**: Automatically link during CSV import
- **Unlink from Transfers Page**: Quick unlink action

## Technical Details

### Database Schema

**sources** table additions:

```sql
starting_balance REAL DEFAULT 0
starting_balance_date TEXT
account_type TEXT CHECK(account_type IN ('asset', 'liability'))
include_in_net_worth BOOLEAN DEFAULT 1
```

**categories** table additions:

```sql
is_transfer BOOLEAN DEFAULT 0
```

**transactions** table additions:

```sql
transfer_linked_transaction_id TEXT REFERENCES transactions(id)
```

### API Endpoints

- `GET /api/sources/balances` - Get all accounts with calculated balances
- `GET /api/net-worth` - Get net worth summary
- `PUT /api/sources/:id` - Update account (including balance info)
- `POST /api/transactions/:id/link-transfer` - Link two transactions
- `DELETE /api/transactions/:id/unlink-transfer` - Unlink a transfer

## Benefits

✅ **Accurate Net Worth**: Track your total assets and liabilities  
✅ **No Double-Counting**: Credit card payments don't appear as expenses  
✅ **Multi-Account Support**: Manage checking, savings, and credit cards together  
✅ **True Spending**: Your budget only shows actual purchases, not transfers  
✅ **Account Reconciliation**: Compare calculated balances with bank statements

## Migration

All existing accounts have been migrated:

- Credit cards → `account_type = 'liability'`
- Other accounts → `account_type = 'asset'`
- "Credit Card Payment" category → `is_transfer = true`

No action needed for existing data!
