/**
 * Migration: Add source_mappings table for flexible CSV column mapping
 *
 * This allows users to map any CSV format to our transaction schema
 * without needing hardcoded parsers for each bank.
 */

const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "..", "budget.db");
const db = new Database(dbPath);

function runMigration() {
  console.log("Starting migration: Add source_mappings table...");

  try {
    // Create source_mappings table
    db.exec(`
      CREATE TABLE IF NOT EXISTS source_mappings (
        id TEXT PRIMARY KEY,
        source_id TEXT NOT NULL,
        name TEXT,
        date_column TEXT NOT NULL,
        description_column TEXT NOT NULL,
        amount_format TEXT NOT NULL CHECK(amount_format IN ('single', 'split')),
        amount_column TEXT,
        debit_column TEXT,
        credit_column TEXT,
        date_format TEXT DEFAULT 'MM/DD/YYYY',
        reverse_sign BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (source_id) REFERENCES sources(id) ON DELETE CASCADE
      );
    `);

    console.log("✓ Created source_mappings table");

    // Create index for faster lookups
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_source_mappings_source_id 
      ON source_mappings(source_id);
    `);

    console.log("✓ Created index on source_id");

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
