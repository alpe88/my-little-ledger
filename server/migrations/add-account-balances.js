/**
 * Migration: Add account balance tracking to sources
 *
 * This enables:
 * - Starting balance for each account
 * - Account type (asset vs liability)
 * - Net worth calculations
 * - Balance history
 */

const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "..", "budget.db");
const db = new Database(dbPath);

function runMigration() {
  console.log("Starting migration: Add account balance tracking...");

  try {
    // Check existing columns
    const tableInfo = db.prepare("PRAGMA table_info(sources)").all();
    const existingColumns = tableInfo.map((col) => col.name);

    // Add starting_balance if not exists
    if (!existingColumns.includes("starting_balance")) {
      db.exec(`
        ALTER TABLE sources 
        ADD COLUMN starting_balance REAL DEFAULT 0;
      `);
      console.log("✓ Added starting_balance column");
    }

    // Add starting_balance_date if not exists
    if (!existingColumns.includes("starting_balance_date")) {
      db.exec(`
        ALTER TABLE sources 
        ADD COLUMN starting_balance_date TEXT;
      `);
      console.log("✓ Added starting_balance_date column");
    }

    // Add account_type if not exists (asset or liability)
    if (!existingColumns.includes("account_type")) {
      db.exec(`
        ALTER TABLE sources 
        ADD COLUMN account_type TEXT DEFAULT 'asset' 
        CHECK(account_type IN ('asset', 'liability'));
      `);
      console.log("✓ Added account_type column");
    }

    // Add include_in_net_worth if not exists
    if (!existingColumns.includes("include_in_net_worth")) {
      db.exec(`
        ALTER TABLE sources 
        ADD COLUMN include_in_net_worth BOOLEAN DEFAULT 1;
      `);
      console.log("✓ Added include_in_net_worth column");
    }

    // Update existing sources to have proper account types
    console.log("\nUpdating existing sources...");

    // Credit cards should be liabilities
    const creditCards = db
      .prepare(
        `
      UPDATE sources 
      SET account_type = 'liability'
      WHERE type = 'credit_card'
    `
      )
      .run();

    if (creditCards.changes > 0) {
      console.log(
        `✓ Updated ${creditCards.changes} credit card(s) to liability type`
      );
    }

    // Other accounts (checking, savings) should be assets
    const assetAccounts = db
      .prepare(
        `
      UPDATE sources 
      SET account_type = 'asset'
      WHERE type IN ('checking', 'savings', 'other')
    `
      )
      .run();

    if (assetAccounts.changes > 0) {
      console.log(
        `✓ Updated ${assetAccounts.changes} account(s) to asset type`
      );
    }

    console.log("\n✓ Migration completed successfully!");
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


