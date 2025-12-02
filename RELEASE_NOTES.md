# My Little Ledger - Release Notes

## Version 2.0 - Multi-Account System with Smart Transfer Linking

### 🎉 Major Features

#### 1. Multi-Account Balance Tracking

- Track balances across multiple accounts (checking, savings, credit cards)
- Set starting balances and dates for accurate calculations
- Distinguish between assets and liabilities
- **Net Worth Dashboard**: See your total financial picture at a glance
- Real-time balance calculations based on transactions

#### 2. Smart Transfer Detection & Linking

- Automatically suggest matching transactions for credit card payments
- **Confidence scoring** (0-100%) for match quality
- Visual indicators for high, medium, and low confidence matches
- Click-to-link interface with confirmation dialog
- Linked transfers are excluded from balance calculations to prevent double-counting

#### 3. Enhanced CSV Import

- **Custom column mapping** for any bank format
- CSV preview before import
- Support for single-column or split debit/credit amounts
- **Reverse sign** option for banks with opposite conventions (like Amex)
- Automatic detection for Chase and Amex formats

#### 4. Transaction Tagging System

- Add multiple tags to transactions for flexible organization
- Create tags on-the-fly while categorizing
- Color-coded tags for easy visual scanning
- Filter and search by tags (coming soon)

### 📊 New Pages

#### Accounts Page (`/accounts`)

- View all accounts with current balances
- Edit starting balances and dates
- See transaction changes over time
- Net worth summary cards (Assets, Liabilities, Net Worth)

#### Transfers Page (`/transfers`)

- See all unlinked credit card payment transactions
- Click to expand and view suggested matches
- Confidence scores with visual progress bars
- One-click linking with confirmation
- Smart detection based on amount, date, and account

### 🔧 Technical Improvements

#### Backend

- New database columns: `starting_balance`, `account_type`, `is_transfer`, `transfer_linked_transaction_id`
- Smart matching algorithm with configurable parameters
- RESTful API endpoints for transfers and balance tracking
- Optimized queries with proper indexes
- Transaction-based migrations for safe schema updates

#### Frontend

- Type-safe TypeScript interfaces
- Clean service layer architecture
- Material UI v7 components
- Responsive design for mobile and desktop
- Real-time updates after linking/unlinking

### 🎯 Use Cases Solved

#### Before: The Double-Counting Problem

```
Credit Card Statement:
- Coffee: -$5
- Payment received: +$500

Checking Account Statement:
- Payment made: -$500

Problem: System shows $505 spent, but only $5 was actual spending!
```

#### After: Clean Separation

```
Credit Card:
- Coffee: -$5 (counted as spending)
- Payment: +$500 (linked → excluded from balance)

Checking Account:
- Payment: -$500 (linked → excluded from balance)

Result: Only $5 counted as spending! ✅
Net Worth = Assets - Liabilities (accurate!)
```

### 📈 Key Benefits

1. **Accurate Net Worth Tracking**: Know your true financial position
2. **No Double-Counting**: Credit card payments don't inflate expenses
3. **Multi-Account Support**: Manage all accounts in one place
4. **Smart Automation**: AI-powered transfer detection saves time
5. **Flexible Import**: Works with any bank's CSV format
6. **Better Organization**: Tags + categories for maximum flexibility

### 🚀 Getting Started

1. **Set Up Accounts**

   - Go to Accounts page
   - Edit each account to set starting balance and date

2. **Import Transactions**

   - Use Import page with custom column mapping
   - Import from both credit card and checking account

3. **Categorize**

   - Go to Transactions page
   - Assign categories to uncategorized transactions
   - Use "Credit Card Payment" for payment transactions

4. **Link Transfers**

   - Go to Transfers page
   - Click on unlinked payments
   - Review suggested matches
   - Click Link on the best match

5. **Track Progress**
   - Dashboard shows Net Worth
   - Accounts page shows all balances
   - Transactions page shows what's linked

### 🔗 API Endpoints (New)

```
GET    /api/sources/balances             - Get all accounts with calculated balances
GET    /api/net-worth                    - Get net worth summary
PUT    /api/sources/:id                  - Update account (including balance info)
POST   /api/transactions/:id/link-transfer   - Link two transactions
DELETE /api/transactions/:id/unlink-transfer - Unlink a transfer
GET    /api/transactions/:id/suggest-matches - Get suggested matches
GET    /api/transfers/candidates          - Get all unlinked transfer transactions
```

### 📚 Documentation

- **[TRANSFER_SYSTEM.md](./TRANSFER_SYSTEM.md)** - Complete guide to transfers and balances
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System architecture
- **[README.md](./README.md)** - Main documentation

### 🐛 Bug Fixes

- Fixed generic CSV parser not handling negative credit values
- Fixed EADDRINUSE errors with proper port management
- Fixed transaction type detection for credit card payments

### 💡 Future Enhancements

- Transfer history view
- Bulk linking operations
- Automatic linking during import
- Investment account support
- Historical balance charts
- Reconciliation tools

---

## Migration from v1.x

All existing data is automatically migrated:

- Credit cards → `account_type = 'liability'`
- Other accounts → `account_type = 'asset'`
- "Credit Card Payment" category → `is_transfer = true`

**No manual action required!**

---

**Built with ❤️ for better personal finance management**

Track your spending, link your transfers, grow your wealth.


