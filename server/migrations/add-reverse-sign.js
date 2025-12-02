/**
 * Migration: Add reverse_sign column to source_mappings
 *
 * For banks that use opposite sign convention (e.g., Amex)
 */

const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "..", "budget.db");
const db = new Database(dbPath);

function runMigration() {
  console.log("Starting migration: Add reverse_sign column...");

  try {
    // Check if column already exists
    const tableInfo = db.prepare("PRAGMA table_info(source_mappings)").all();
    const hasColumn = tableInfo.some((col) => col.name === "reverse_sign");

    if (hasColumn) {
      console.log("✓ Column reverse_sign already exists");
    } else {
      // Add reverse_sign column
      db.exec(`
        ALTER TABLE source_mappings 
        ADD COLUMN reverse_sign BOOLEAN DEFAULT 0;
      `);
      console.log("✓ Added reverse_sign column");
    }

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


