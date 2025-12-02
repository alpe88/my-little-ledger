/**
 * Migration: Add transaction tagging system
 *
 * Allows adding multiple tags to transactions for better organization
 * separate from categories (which are for budgeting)
 */

const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "..", "budget.db");
const db = new Database(dbPath);

function runMigration() {
  console.log("Starting migration: Add transaction tagging system...");

  try {
    // Create tags table
    db.exec(`
      CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        color TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("✓ Created tags table");

    // Create transaction_tags junction table (many-to-many)
    db.exec(`
      CREATE TABLE IF NOT EXISTS transaction_tags (
        transaction_id TEXT NOT NULL,
        tag_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (transaction_id, tag_id),
        FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );
    `);

    console.log("✓ Created transaction_tags junction table");

    // Create indexes for faster lookups
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_transaction_tags_transaction_id 
      ON transaction_tags(transaction_id);
    `);

    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_transaction_tags_tag_id 
      ON transaction_tags(tag_id);
    `);

    console.log("✓ Created indexes");

    console.log("✓ Migration completed successfully!");
  } catch (error) {
    console.error("✗ Migration failed:", error.message);
    process.exit(1);
  } finally {
    db.close();
  }
}

// Run if called directly
if (require.main === module) {
  runMigration();
}

module.exports = { runMigration };


