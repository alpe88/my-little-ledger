# My Little Ledger 💰

A personal budgeting application with SQLite backend and React frontend.

## ✨ Features

### 💼 Multi-Account System (NEW!)

- Track balances across multiple accounts
- Support for assets (checking, savings) and liabilities (credit cards)
- **Net worth calculation** (Assets - Liabilities)
- Starting balance configuration per account
- Transfer linking to avoid double-counting payments

### 📊 Budget Management

- Set monthly spending limits by category
- Track allocated vs actual spending
- Create custom categories with colors
- Hierarchical categories with subcategories
- Budget wizard for quick setup
- **Transaction tagging** for flexible organization

### 📥 CSV Import

- Auto-detect bank formats (Chase, Amex)
- **Custom column mapping** for any bank format
- Bulk import transactions
- CSV preview before import
- Preserve original data for audit

### 💳 Transaction Tracking

- Categorize expenses
- Track debits (money in) vs credits (money out)
- Multiple source accounts (checking, credit cards, etc.)
- **Transfer category** for credit card payments
- Auto-categorization rules
- Transaction tags

### 📈 Analytics & Trends

- Spending by category
- Monthly income vs expenses
- Savings rate calculation
- Budget vs actual comparisons
- **Account balances** over time

### 🎨 Modern UI

- Material UI v7 with custom theme
- Light/Dark mode support
- Responsive design
- Clean, intuitive interface

## 🚀 Quick Start

```bash
# From the website directory
cd website
npm install
npm run dev
```

This starts **both** frontend and backend:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

## 📁 Project Structure

```
my-little-ledger/
├── website/          # React frontend
│   ├── src/
│   │   ├── routes/           # Pages (TanStack Router)
│   │   ├── services/         # API client layer
│   │   ├── theme/            # MUI theme system
│   │   └── types/            # TypeScript interfaces
│   └── package.json
│
├── server/           # Node.js + SQLite backend
│   ├── database.js           # SQLite setup
│   ├── server.js             # Express API
│   ├── parsers/              # CSV parsers (Chase, Amex, etc.)
│   ├── budget.db             # SQLite database (auto-created)
│   └── package.json
│
├── SETUP_GUIDE.md    # Detailed setup instructions
├── ARCHITECTURE.md   # System architecture docs
└── README.md         # This file
```

## 🏗️ Architecture

**Frontend** → **API Services** → **Express Server** → **Parser Registry** → **SQLite**

- **Functional approach**: No classes, pure functions
- **Type-safe**: TypeScript on frontend
- **Clean separation**: Each layer has single responsibility
- **Extensible**: Easy to add new parsers and features

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system design.

## 💾 Data Storage

Uses **SQLite** for local storage:

- Single file database (`server/budget.db`)
- ACID transactions
- Fast queries with indexes
- Easy backup (just copy the file)

## 📥 CSV Import

### Supported Banks

- **Chase Credit Card**
- **American Express**

### Adding New Banks

Create a parser in `server/parsers/`:

```javascript
const yourBankParser = {
  name: "Your Bank Name",
  detect: (headers) => headers.includes("YourUniqueColumn"),
  parse: (csvText) => {
    // Transform CSV → normalized transactions
    return transactions;
  },
};
```

Register in `server/parsers/registry.js`.

## 🔌 API Endpoints

- **Transactions**: GET, POST, PUT, DELETE `/api/transactions`
- **Categories**: GET, POST, PUT, DELETE `/api/categories`
- **Analytics**: GET `/api/analytics/by-category`, `/cash-flow`, `/monthly-trends`
- **Sources**: GET, POST `/api/sources`

Full API documentation in [server/README.md](./server/README.md).

## 🛠️ Tech Stack

### Frontend

- React 19 + TypeScript
- TanStack Router (file-based routing)
- Material UI v7 (custom theme)
- Vite (build tool)

### Backend

- Node.js + Express
- better-sqlite3
- Functional architecture
- CSV parsing per bank

## 📖 Documentation

- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Installation and running
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design and data flow
- **[TRANSFER_SYSTEM.md](./TRANSFER_SYSTEM.md)** - Multi-account & transfer linking guide (NEW!)
- **[website/README.md](./website/README.md)** - Frontend details
- **[server/README.md](./server/README.md)** - Backend API docs
- **[website/QUICK_START.md](./website/QUICK_START.md)** - Usage guide

## 🎯 Key Concepts

### Terminology

- **Debit** = Money IN (salary, income, deposits)
- **Credit** = Money OUT (bills, purchases, expenses)
- **Net Flow** = Total Debits - Total Credits

This matches standard banking terminology.

### Data Flow

1. Upload CSV → Auto-detect format → Parse → Normalize
2. Insert into SQLite → Return success
3. Frontend fetches → Display in UI

## 💡 Future Enhancements

- [ ] Recurring transaction detection
- [ ] Bill reminders
- [ ] Export reports (PDF/Excel)
- [ ] Budget templates
- [ ] Multi-currency support
- [ ] Receipt uploads
- [ ] Goal tracking
- [ ] Investment tracking

## 🐛 Troubleshooting

### Port Already in Use

```bash
lsof -ti:3001 | xargs kill -9  # Kill backend
lsof -ti:5173 | xargs kill -9  # Kill frontend
```

### Database Issues

```bash
rm server/*.db-shm server/*.db-wal  # Remove lock files
```

### Import Not Working

Check server logs for parser detection errors.

## 📦 Backup & Restore

**Backup:**

```bash
cp server/budget.db server/backup-$(date +%Y%m%d).db
```

**Restore:**

```bash
cp server/backup-20240115.db server/budget.db
```

## 🤝 Contributing

This is a personal project, but suggestions welcome!

## 📄 License

MIT - Use freely for personal budgeting.

---

**Built with ❤️ for personal finance management**

Track your spending, understand your money, achieve your goals.
