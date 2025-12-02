# CMS Features - My Little Ledger

## Overview

All data is now persisted to SQLite via the Node.js backend. The frontend uses custom React hooks to interact with the API and manage state.

## Implemented Features

### 1. Budget Categories Management

**Location**: `/budget` route

**Features**:

- ✅ View all budget categories with allocated amounts
- ✅ Create new categories with custom name, amount, and color
- ✅ Update allocated amounts for existing categories (inline editing)
- ✅ Delete categories
- ✅ Real-time calculation of total allocated budget
- ✅ Visual color badges for each category

**Backend API**:

- `GET /api/categories` - Fetch all categories
- `POST /api/categories` - Create new category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

**Hook**: `use-categories.ts`

---

### 2. Transaction Management

**Location**: `/transactions` route

**Features**:

- ✅ View all transactions in a sortable table
- ✅ Filter by date range, category, source, and type
- ✅ Categorize transactions via dropdown (inline editing)
- ✅ View transaction details (date, description, amount, source)
- ✅ Visual indicators for income (debit) vs expenses (credit)
- ✅ Real-time summary calculations (total income, total expenses, net flow)

**Backend API**:

- `GET /api/transactions` - Fetch all transactions (with optional filters)
- `POST /api/transactions` - Create new transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction

**Hook**: `use-transactions.ts`

---

### 3. CSV Import

**Location**: `/import` route

**Features**:

- ✅ Import CSV files from various banks
- ✅ Auto-detect CSV format (Chase, Amex)
- ✅ Parse and validate CSV data
- ✅ Bulk insert transactions into database
- ✅ Source tracking (e.g., "Chase Checking", "Amex Card")
- ✅ Success/error feedback

**Backend API**:

- `POST /api/transactions/import` - Import CSV with source ID

**Supported Formats**:

- **Chase Credit Card**: Transaction Date, Post Date, Description, Category, Type, Amount
- **American Express**: Date, Description, Card Member, Account #, Amount

**Extensible**: Add new parsers in `server/parsers/` directory

**Hook**: `use-transactions.ts` (`importCSV` function)

---

### 4. Analytics & Trends

**Location**: `/trends` route

**Features**:

- ✅ View spending by category vs allocated budget
- ✅ Visual progress bars showing budget utilization
- ✅ Over-budget warnings (color-coded: red for over, yellow for near limit)
- ✅ Monthly expense trends
- ✅ Savings rate calculation
- ✅ Income vs expenses comparison
- ✅ Historical monthly data (last 12 months)

**Backend API**:

- `GET /api/analytics/by-category` - Spending by category
- `GET /api/analytics/cash-flow` - Income vs expenses summary
- `GET /api/analytics/monthly-trends` - Historical trends

**Hook**: `use-analytics.ts`

---

### 5. Dashboard

**Location**: `/` (home) route

**Features**:

- ✅ Real-time summary cards (total income, total expenses, net flow, transaction count)
- ✅ Quick navigation to main features
- ✅ Live data display from API
- ✅ Loading states and error handling

**Hooks**: `use-analytics.ts`, `use-transactions.ts`

---

## Architecture

### Frontend

- **Framework**: React 19 + TypeScript
- **Router**: TanStack Router (file-based routing)
- **UI**: Material UI v7 with custom theme
- **State Management**: React hooks (`useState`, `useEffect`)
- **API Communication**: Centralized services (`services/` directory)

### Backend

- **Server**: Node.js + Express
- **Database**: SQLite (better-sqlite3)
- **Persistence**: Single file database (`server/budget.db`)
- **CSV Parsing**: Registry pattern with pluggable parsers

### Code Style

- ✅ Kebab-case file names (`use-categories.ts`, `theme-provider.tsx`)
- ✅ Function declarations over const arrow functions
- ✅ Snake_case for API/database fields (`allocated_amount`, `category_id`)
- ✅ CamelCase for TypeScript interfaces

---

## Data Flow

```
User Action (UI Component)
    ↓
Custom Hook (use-categories, use-transactions, use-analytics)
    ↓
Service Layer (services/transactions.ts, etc.)
    ↓
API Fetcher (services/api.ts)
    ↓
Express Backend (server/server.js)
    ↓
SQLite Database (server/budget.db)
```

---

## Default Data

### Pre-populated Categories:

1. Housing
2. Utilities
3. Groceries
4. Transportation
5. Entertainment
6. Dining Out
7. Shopping
8. Healthcare
9. Savings
10. Other

All start with $0 allocated amount and can be customized.

---

## Running the Application

### Development (both frontend & backend):

```bash
cd website
npm run dev
```

This starts:

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

### Production Build:

```bash
cd website
npm run build
npm run preview
```

---

## Future Enhancements

**Potential additions**:

- Transaction filtering and search
- Recurring transactions
- Budget templates
- Export to CSV
- Multi-month budget planning
- Bill reminders
- Receipt attachments
- Multiple user accounts
- Budget goals and forecasting


