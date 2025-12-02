const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "../budget.db"));

console.log("Starting migration: add transaction_rules table...");

try {
  // Check if table already exists
  const tables = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='transaction_rules'"
    )
    .all();

  if (tables.length > 0) {
    console.log(
      "✓ Table 'transaction_rules' already exists. Skipping migration."
    );
  } else {
    db.exec(`
      CREATE TABLE IF NOT EXISTS transaction_rules (
        id TEXT PRIMARY KEY,
        pattern TEXT NOT NULL,
        match_type TEXT NOT NULL CHECK(match_type IN ('contains', 'starts_with', 'exact')),
        category_id TEXT NOT NULL,
        source_id TEXT,
        priority INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id),
        FOREIGN KEY (source_id) REFERENCES sources(id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_transaction_rules_priority ON transaction_rules(priority DESC);
    `);
    console.log("✓ Created transaction_rules table");
  }

  console.log("✓ Migration completed successfully");
} catch (error) {
  console.error("Migration failed:", error.message);
} finally {
  db.close();
}


