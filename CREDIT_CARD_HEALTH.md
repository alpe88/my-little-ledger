# Credit Card Health Feature

## Overview

Track whether you're paying off your credit cards in full or accumulating debt. This feature helps you understand your payment behavior and the cost of carrying balances.

## What's Implemented

### 1. Database Changes

- Added `exclude_from_budget` column to categories
- Created three special categories:
  - **Credit Card Payment** (exclude_from_budget = 1)
  - **Transfer** (exclude_from_budget = 1)
  - **Interest & Fees** (exclude_from_budget = 0) - Counts as expense!

### 2. API Endpoints

- `GET /api/credit-health` - Per-card breakdown
- `GET /api/credit-health/summary` - Overall summary

### 3. Credit Health Dashboard

New page showing:

- **Overall Summary Cards**:

  - Total Charges (what you spent)
  - Total Payments (what you paid)
  - Net Debt Change (accumulating or paying down)
  - Interest & Fees (cost of debt)

- **Status Alerts**:

  - 🎉 Paid in full: Green success message
  - ⚠️ Carrying balance: Yellow warning with details
  - Shows payment rate and outstanding balance

- **Per-Card Table**:
  - Card name
  - Charges vs Payments
  - Interest charged
  - Net change (positive = debt, negative = paid down)
  - Payment rate (% paid)
  - Visual progress bar
  - Status chip (Paid in Full / Partial Payment / Accumulating Debt)

## How to Use

### Step 1: Categorize Payments

Create transaction rules:

1. Go to **Rules** page
2. Create rule:
   - Pattern: `PAYMENT THANK YOU`
   - Match Type: Contains
   - Category: Credit Card Payment
3. Create rule:
   - Pattern: `ONLINE PAYMENT`
   - Match Type: Contains
   - Category: Credit Card Payment
4. Create rule:
   - Pattern: `INTEREST CHARGED`
   - Match Type: Contains
   - Category: Interest & Fees

### Step 2: Apply Rules

1. Click "Apply Rules to Uncategorized"
2. Payments and interest get categorized automatically

### Step 3: View Health Dashboard

1. Go to **Card Health** in navigation
2. See current month's summary
3. Review per-card breakdown

## Understanding the Metrics

### Total Charges

Sum of all purchases/charges on your cards this month (excludes payments and transfers)

### Total Payments

Sum of all payments you made to credit cards this month

### Net Debt Change

```
Net Debt = Total Charges - Total Payments
```

- **Positive (+)**: You're accumulating debt (spent more than you paid)
- **Negative (-)**: You're paying down debt (paid more than you spent)
- **Zero (0)**: Paid in full!

### Payment Rate

```
Payment Rate = (Total Payments / Total Charges) × 100%
```

- **100%+**: Paid in full (or paying down previous balance)
- **50-99%**: Partial payment, accumulating some debt
- **<50%**: Large debt accumulation, high risk

### Interest & Fees

Real cost of carrying a balance. This counts as an expense in your budget because it's money you're losing.

## Example Scenario

**Your Citi Card this month:**

- Charges: $2,000.00
- Payments: $1,500.00
- Interest: $83.77

**Analysis:**

- Payment Rate: 75% (partial payment)
- Net Debt: +$500.00 (accumulating debt)
- Cost: $83.77 in interest (money lost)

**Status:** ⚠️ Accumulating Debt

**Action:** Pay the remaining $500 to avoid more interest next month!

## Why This Matters

### Financial Health Indicators

1. **Paid in Full**: Best practice, no interest charges
2. **Carrying Balance**: Accumulating debt, paying interest
3. **Large Interest Charges**: Sign of ongoing debt problems

### Budget Impact

- Payments **don't** count as expenses (they're debt repayment)
- Interest **does** count as expense (real money lost)
- This keeps your budget accurate

### Debt Tracking

- See if you're going deeper into debt
- Track progress if paying down balances
- Identify problem cards

## Suggested Transaction Rules

Add these to auto-categorize:

```
Pattern: "PAYMENT THANK YOU"
Match: Contains
Category: Credit Card Payment
→ Auto-categorizes card payments

Pattern: "ONLINE PAYMENT"
Match: Contains
Category: Credit Card Payment
→ Catches online payments

Pattern: "INTEREST CHARGED"
Match: Contains
Category: Interest & Fees
→ Tracks cost of debt

Pattern: "TRANSFER"
Match: Contains
Category: Transfer
→ Excludes account transfers
```

## Tips for Healthy Credit

1. **Pay in Full**: Aim for 100% payment rate each month
2. **Track Interest**: If you see interest charges, prioritize paying down that card
3. **Set Alerts**: Use the dashboard to monitor if you're accumulating debt
4. **Auto-Pay**: Set up at least minimum payment to avoid late fees
5. **Budget for Debt**: If carrying balance, budget to pay more than minimum

## Future Enhancements

1. **Historical Tracking**: Month-over-month trends
2. **Debt Payoff Calculator**: "How long until paid off?"
3. **Payment Reminders**: Alert before due dates
4. **Credit Utilization**: Track % of credit limit used
5. **Multi-Month View**: See payment patterns over time


