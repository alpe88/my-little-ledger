# Architecture Overview

Clean, layered architecture with SQLite backend and React frontend.

## 🏗️ System Architecture

```
┌─────────────────────────────────────────┐
│         React UI (Port 5173)            │
│   Components, Routes, Theme             │
└──────────────────┬──────────────────────┘
                   │ HTTP/JSON
┌──────────────────▼──────────────────────┐
│      Frontend Services Layer            │
│  - transactionService                   │
│  - categoryService                      │
│  - analyticsService                     │
└──────────────────┬──────────────────────┘
                   │ fetch()
┌──────────────────▼──────────────────────┐
│    Express API Server (Port 3001)       │
│  RESTful endpoints + CORS               │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│         Parser Registry                 │
│  Detects & routes to correct parser    │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│      Bank-Specific Parsers              │
│  - Chase, Amex, (+ more)                │
│  - Pure functions, no classes           │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│      SQLite Database (budget.db)        │
│  - Transactions, Categories, etc.       │
│  - ACID transactions                    │
│  - Single file, easy backup             │
└─────────────────────────────────────────┘
```

## 📊 Data Flow

### Import CSV Flow

```
1. User uploads CSV file in UI
   ↓
2. Frontend reads file as text
   ↓
3. POST /api/transactions/import
   { csvText, sourceId }
   ↓
4. Server: parseCSV(csvText, sourceId)
   ↓
5. Parser Registry detects format
   ↓
6. Bank-specific parser transforms
   ↓
7. Normalized transactions
   ↓
8. SQLite INSERT (transactional)
   ↓
9. Response: { count, success }
   ↓
10. Frontend refreshes transaction list
```

### Query Flow

```
1. Component needs data
   ↓
2. Call service function
   const txns = await transactionService.getAll()
   ↓
3. Fetch API request
   GET /api/transactions
   ↓
4. Server queries SQLite
   SELECT * FROM transactions
   ↓
5. JSON response
   ↓
6. React state updates
   ↓
7. UI re-renders
```

## 🗂️ Database Schema

```sql
-- Core transaction data
transactions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  type TEXT CHECK(type IN ('debit', 'credit')),
  category_id TEXT,
  source TEXT NOT NULL,
  imported BOOLEAN,
  created_at DATETIME,
  updated_at DATETIME
)

-- Budget categories
categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  allocated_amount REAL DEFAULT 0,
  color TEXT,
  created_at DATETIME
)

-- Bank accounts, credit cards
sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT CHECK(type IN ('checking', 'savings', 'credit_card', 'other')),
  parser_name TEXT,
  created_at DATETIME
)

-- Monthly budget plans
budgets (
  id TEXT PRIMARY KEY,
  month TEXT NOT NULL,
  category_id TEXT NOT NULL,
  allocated_amount REAL,
  UNIQUE(month, category_id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
)

-- Auto-categorization
category_rules (
  id TEXT PRIMARY KEY,
  pattern TEXT NOT NULL,
  category_id TEXT NOT NULL,
  created_at DATETIME,
  FOREIGN KEY (category_id) REFERENCES categories(id)
)
```

## 📁 File Structure

```
my-little-ledger/
├── website/                    # Frontend
│   ├── src/
│   │   ├── routes/            # Pages (TanStack Router)
│   │   │   ├── __root.tsx     # Layout
│   │   │   ├── index.tsx      # Dashboard
│   │   │   ├── budget.tsx     # Budget allocation
│   │   │   ├── import.tsx     # CSV import
│   │   │   ├── transactions.tsx
│   │   │   └── trends.tsx
│   │   ├── services/          # API client layer
│   │   │   ├── api.ts         # Fetch wrapper
│   │   │   ├── transactions.ts
│   │   │   ├── categories.ts
│   │   │   └── analytics.ts
│   │   ├── components/
│   │   │   └── Navigation.tsx
│   │   ├── theme/             # MUI theme
│   │   │   ├── ThemeProvider.tsx
│   │   │   ├── themePrimitives.ts
│   │   │   ├── ColorModeSelect.tsx
│   │   │   └── customizations.tsx
│   │   ├── types/
│   │   │   └── budget.ts      # TypeScript interfaces
│   │   └── main.tsx
│   └── package.json
│
└── server/                     # Backend
    ├── database.js            # SQLite setup + schema
    ├── server.js              # Express routes
    ├── parsers/               # CSV parsers
    │   ├── registry.js        # Parser detection
    │   ├── chase.js           # Chase Credit Card
    │   └── amex.js            # American Express
    ├── budget.db              # SQLite file (auto-created)
    └── package.json
```

## 🎯 Design Principles

### 1. **Functional Approach**

- No classes, pure functions
- Easy to test and reason about
- Composable and modular

### 2. **Separation of Concerns**

- Frontend handles UI/UX
- Backend handles data and business logic
- Parsers are isolated and swappable

### 3. **Type Safety**

- TypeScript on frontend
- Clear interfaces between layers
- Runtime validation where needed

### 4. **Extensibility**

- Add new parsers without touching core code
- Swap storage (SQLite → Postgres) easily
- Plugin architecture for features

### 5. **Single Source of Truth**

- SQLite database is the authority
- Frontend mirrors backend state
- No complex state management needed

## 🔌 API Contracts

### Request/Response Format

All API responses follow this pattern:

**Success:**

```json
{
  "id": "uuid",
  "date": "2024-01-15",
  "description": "Grocery Store",
  "amount": 45.23,
  "type": "credit",
  ...
}
```

**Error:**

```json
{
  "error": "Error message description"
}
```

### Common Headers

```http
Content-Type: application/json
Access-Control-Allow-Origin: *
```

## 🧩 Parser Interface

All bank parsers implement this interface:

```javascript
const parser = {
  name: string,           // Display name
  detect: (headers) => boolean,
  parse: (csvText) => Transaction[]
}
```

**detect()** - Identifies if CSV matches this format  
**parse()** - Transforms CSV → normalized transactions

### Normalized Transaction Format

```javascript
{
  date: "2024-01-15",     // YYYY-MM-DD
  description: string,     // Transaction description
  amount: number,          // Positive number (absolute value)
  type: 'debit' | 'credit' // debit = money in, credit = money out
}
```

## 🚀 Adding Features

### New Parser

1. Create `server/parsers/your-bank.js`
2. Export parser object with `detect` and `parse`
3. Add to `registry.js` parsers array

### New API Endpoint

1. Add route in `server/server.js`
2. Query SQLite database
3. Return JSON response

### New Frontend Feature

1. Add route in `src/routes/`
2. Create service function in `src/services/`
3. Use in component with hooks

## 🔒 Security Considerations

**Current:** Local-only, no auth needed

**Future (if multi-user):**

- Add JWT authentication
- Row-level security in queries
- Rate limiting on API
- Input validation and sanitization

## 📈 Performance

**SQLite optimizations:**

- Indexes on frequently queried columns (date, category, source)
- Prepared statements (prevents SQL injection, faster)
- Transactions for bulk operations

**Frontend:**

- React Query or SWR for caching (future)
- Lazy loading routes (TanStack Router built-in)
- Optimistic updates for better UX

## 🧪 Testing Strategy

**Frontend:**

- Unit tests for services (mock fetch)
- Component tests with React Testing Library
- E2E tests with Playwright

**Backend:**

- Unit tests for parsers (pure functions)
- Integration tests for API routes
- SQLite in-memory database for tests

## 📦 Deployment Options

### Option 1: Desktop App (Tauri)

- Bundle as native app
- SQLite file in user's documents
- Best for personal use

### Option 2: Docker Container

- Package frontend + backend
- Mount volume for database
- Easy backup and restore

### Option 3: VPS/Cloud

- Deploy on DigitalOcean, Fly.io, etc.
- Add authentication
- Multi-user support

---

**Built with:** Node.js, Express, SQLite, React, TypeScript, Material UI


