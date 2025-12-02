# Setup Guide - My Little Ledger

Complete setup guide for running the budgeting app with SQLite backend.

## 📁 Project Structure

```
my-little-ledger/
├── website/          # React frontend
│   ├── src/
│   │   ├── routes/           # Pages
│   │   ├── services/         # API client layer
│   │   ├── theme/            # MUI theme
│   │   └── types/            # TypeScript types
│   └── package.json
├── server/           # Node.js + SQLite backend
│   ├── database.js           # SQLite setup
│   ├── server.js             # Express API
│   ├── parsers/              # CSV parsers (Chase, Amex, etc.)
│   ├── budget.db             # SQLite database (auto-created)
│   └── package.json
└── SETUP_GUIDE.md    # This file
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Install frontend dependencies
cd website
npm install

# Install backend dependencies
cd ../server
npm install
```

### 2. Run the App

From the `website/` directory:

```bash
npm run dev
```

This starts **both** the frontend and backend:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

## 🔧 Individual Commands

### Frontend Only

```bash
cd website
npm run dev:web
```

### Backend Only

```bash
cd server
npm run dev
```

## 📊 Database

The SQLite database (`budget.db`) is created automatically on first run.

### Tables Created

- `transactions` - All financial transactions
- `categories` - Budget categories (pre-populated)
- `sources` - Bank accounts and credit cards
- `budgets` - Monthly budget allocations
- `category_rules` - Auto-categorization rules

### Default Categories

The database comes pre-populated with:

- Housing, Utilities, Groceries
- Transportation, Entertainment, Dining Out
- Shopping, Healthcare, Savings, Other

## 📥 CSV Import

### Supported Formats

The app auto-detects CSV formats from:

- **Chase Credit Card**
- **American Express**

### Example CSV Formats

**Chase:**

```csv
Transaction Date,Post Date,Description,Category,Type,Amount,Memo
01/15/2024,01/16/2024,Grocery Store,Food,Sale,45.23,
```

**Amex:**

```csv
Date,Description,Card Member,Account #,Amount
01/15/2024,Grocery Store,John Doe,xxxx-xxxxx-1234,-45.23
```

### Adding New Bank Parsers

Create a new file in `server/parsers/your-bank.js`:

```javascript
const yourBankParser = {
  name: "Your Bank Name",

  detect: (headers) => {
    return headers.includes("YourUniqueColumn");
  },

  parse: (csvText) => {
    // Parse CSV and return array of transactions
    const lines = csvText.split("\n");
    // ... parsing logic
    return transactions;
  },
};

module.exports = { yourBankParser };
```

Then register it in `server/parsers/registry.js`:

```javascript
const { yourBankParser } = require("./your-bank");
const parsers = [chaseParser, amexParser, yourBankParser];
```

## 🔌 API Endpoints

### Transactions

- `GET /api/transactions` - Get all (with filters)
- `POST /api/transactions` - Create new
- `PUT /api/transactions/:id` - Update
- `DELETE /api/transactions/:id` - Delete
- `POST /api/transactions/import` - Import CSV

### Categories

- `GET /api/categories` - Get all
- `POST /api/categories` - Create
- `PUT /api/categories/:id` - Update
- `DELETE /api/categories/:id` - Delete

### Analytics

- `GET /api/analytics/by-category` - Spending by category
- `GET /api/analytics/cash-flow` - Income vs expenses
- `GET /api/analytics/monthly-trends` - Historical data

### Sources

- `GET /api/sources` - Get all sources
- `POST /api/sources` - Add source

## 💾 Backup & Restore

### Backup Database

```bash
cp server/budget.db server/budget-backup-$(date +%Y%m%d).db
```

### Restore from Backup

```bash
cp server/budget-backup-20240115.db server/budget.db
```

## 🎨 Frontend Services

The frontend uses a service layer to communicate with the API:

```typescript
// Import a service
import { transactionService } from "../services/transactions";

// Get all transactions
const transactions = await transactionService.getAll();

// Import CSV
const result = await transactionService.importCSV(csvText, "chase-checking");
```

Available services:

- `transactionService` - Transaction CRUD operations
- `categoryService` - Category management
- `analyticsService` - Data aggregation and insights

## 🛠️ Development

### Frontend Stack

- React 19 + TypeScript
- TanStack Router (file-based routing)
- Material UI v7 (theming)
- Vite (build tool)

### Backend Stack

- Node.js + Express
- better-sqlite3 (SQLite)
- Functional architecture (no classes)
- CSV parsers per bank

## 🐛 Troubleshooting

### Port Already in Use

If port 3001 or 5173 is taken:

```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Kill process on port 5173
lsof -ti:5173 | xargs kill -9
```

### Database Locked

If you get a "database is locked" error:

```bash
# Remove lock files
rm server/*.db-shm server/*.db-wal
```

### API Connection Failed

1. Make sure the server is running (`cd server && npm run dev`)
2. Check `http://localhost:3001/api/transactions` in browser
3. Verify CORS is enabled in `server/server.js`

### CSV Import Fails

1. Check your CSV format matches a supported parser
2. Look at server logs for parser detection
3. Add console.log in the parser to debug

## 📝 Environment Variables

Create a `.env` file in `website/` (optional):

```env
VITE_API_URL=http://localhost:3001/api
```

Default is `http://localhost:3001/api` if not set.

## 🚢 Production Build

### Frontend

```bash
cd website
npm run build
# Static files in dist/
```

### Backend

The backend runs as-is in production:

```bash
cd server
npm start  # Uses node instead of nodemon
```

## 📚 Additional Resources

- **Frontend README**: `website/README.md`
- **Backend README**: `server/README.md`
- **Quick Start**: `website/QUICK_START.md`

---

**Need Help?** Check the individual README files in each directory or inspect the server logs for errors.


