const Database = require("better-sqlite3");
const path = require("path");

// Create database file in server directory
const db = new Database(path.join(__dirname, "budget.db"));

// Enable foreign keys
db.pragma("foreign_keys = ON");

// Create tables
db.exec(`
  -- Transactions table
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('debit', 'credit')),
    category_id TEXT,
    source TEXT NOT NULL,
    notes TEXT,
    imported BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  -- Categories table (Budget + Tags model)
  -- parent_id = NULL: Budget category (has allocated_amount)
  -- parent_id = <id>: Tag (for analytics, allocated_amount = 0)
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    allocated_amount REAL DEFAULT 0,
    color TEXT,
    parent_id TEXT REFERENCES categories(id),
    exclude_from_budget BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  -- Sources table (bank accounts, credit cards)
  CREATE TABLE IF NOT EXISTS sources (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('checking', 'savings', 'credit_card', 'other')),
    parser_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  -- Budget allocations by month
  CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    month TEXT NOT NULL,
    category_id TEXT NOT NULL,
    allocated_amount REAL NOT NULL DEFAULT 0,
    UNIQUE(month, category_id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );
  
  -- Transaction rules (auto-categorization)
  CREATE TABLE IF NOT EXISTS transaction_rules (
    id TEXT PRIMARY KEY,
    pattern TEXT NOT NULL,
    match_type TEXT NOT NULL CHECK(match_type IN ('contains', 'starts_with', 'exact')),
    category_id TEXT NOT NULL REFERENCES categories(id),
    source_id TEXT REFERENCES sources(id),
    priority INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  -- Transaction splits (split one transaction across multiple categories)
  CREATE TABLE IF NOT EXISTS transaction_splits (
    id TEXT PRIMARY KEY,
    transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id),
    amount REAL NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  -- Indexes for performance
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
  CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(source);
  CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
  CREATE INDEX IF NOT EXISTS idx_budgets_month ON budgets(month);
  CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
  CREATE INDEX IF NOT EXISTS idx_transaction_splits_transaction ON transaction_splits(transaction_id);
  CREATE INDEX IF NOT EXISTS idx_transaction_splits_category ON transaction_splits(category_id);
`);

// Insert default categories if empty (Budget + Tags model)
const categoryCount = db
  .prepare("SELECT COUNT(*) as count FROM categories")
  .get();
if (categoryCount.count === 0) {
  const insertCategory = db.prepare(`
    INSERT INTO categories (id, name, allocated_amount, color, parent_id, exclude_from_budget)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Budget categories (parent_id = null, exclude_from_budget = 0)
  // Users set budgets here and create tags as needed
  const defaultCategories = [
    ["housing", "Housing", 0, "#1976d2", null, 0],
    ["utilities", "Utilities", 0, "#388e3c", null, 0],
    ["food-dining", "Food & Dining", 0, "#f57c00", null, 0],
    ["transportation", "Transportation", 0, "#7b1fa2", null, 0],
    ["entertainment", "Entertainment", 0, "#c2185b", null, 0],
    ["shopping", "Shopping", 0, "#0288d1", null, 0],
    ["healthcare", "Healthcare", 0, "#00796b", null, 0],
    ["travel", "Travel", 0, "#E91E63", null, 0],
    ["savings", "Savings", 0, "#558b2f", null, 0],
    ["interest-fees", "Interest & Fees", 0, "#F44336", null, 0],
    ["other", "Other", 0, "#757575", null, 0],

    // Special categories (exclude_from_budget = 1)
    ["credit-card-payment", "Credit Card Payment", 0, "#4CAF50", null, 1],
    ["transfer", "Transfer", 0, "#2196F3", null, 1],
  ];

  const insertMany = db.transaction((categories) => {
    for (const cat of categories) {
      insertCategory.run(cat);
    }
  });

  insertMany(defaultCategories);
  console.log("✓ Inserted default categories (Budget + Tags model)");
}

console.log("✓ Database initialized");

module.exports = db;
