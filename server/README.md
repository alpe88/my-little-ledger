# My Little Ledger - Server

SQLite backend for the budgeting application.

## Setup

```bash
npm install
```

## Run

```bash
# Development with auto-reload
npm run dev

# Production
npm start
```

The server runs on **http://localhost:3001**

## Database

The SQLite database file (`budget.db`) is created automatically on first run.

### Tables

- **transactions** - All financial transactions
- **categories** - Budget categories
- **sources** - Bank accounts and credit cards
- **budgets** - Monthly budget allocations
- **category_rules** - Auto-categorization rules

## API Endpoints

### Transactions

- `GET /api/transactions` - Get all transactions (with optional filters)
- `GET /api/transactions/:id` - Get single transaction
- `POST /api/transactions` - Create transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `POST /api/transactions/import` - Import CSV

### Categories

- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Analytics

- `GET /api/analytics/by-category` - Spending breakdown by category
- `GET /api/analytics/cash-flow` - Income vs expenses summary
- `GET /api/analytics/monthly-trends` - Monthly spending trends

### Sources

- `GET /api/sources` - Get all bank/card sources
- `POST /api/sources` - Add new source

## CSV Parsers

Located in `parsers/` directory:

- **chase.js** - Chase Credit Card format
- **amex.js** - American Express format

### Adding a New Parser

Create a new file `parsers/your-bank.js`:

```javascript
const yourBankParser = {
  name: "Your Bank Name",

  detect: (headers) => {
    return headers.includes("YourUniqueColumn");
  },

  parse: (csvText) => {
    // Parse and return array of transactions
    return [];
  },
};

module.exports = { yourBankParser };
```

Then register it in `parsers/registry.js`.

## Database Backup

Simply copy the `budget.db` file to back up all your data.

```bash
cp budget.db budget-backup-$(date +%Y%m%d).db
```


