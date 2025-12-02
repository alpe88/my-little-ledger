/**
 * Migration: Add transfer support for credit card payments
 *
 * This enables:
 * - Marking categories as "transfer" types (e.g., Credit Card Payment)
 * - Linking transactions between accounts to avoid double-counting
 * - Proper balance calculations that exclude transfer-linked transactions
 */

const Database = require("better-sqlite3");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const dbPath = path.join(__dirname, "..", "budget.db");
const db = new Database(dbPath);

try {
  console.log("\n🚀 Starting transfer support migration...\n");

  db.exec("BEGIN TRANSACTION");

  // Step 1: Add is_transfer column to categories
  console.log("Adding is_transfer column to categories...");
  const categoryTableInfo = db.prepare("PRAGMA table_info(categories)").all();
  const hasCategoryTransferColumn = categoryTableInfo.some(
    (col) => col.name === "is_transfer"
  );

  if (!hasCategoryTransferColumn) {
    db.exec(`
      ALTER TABLE categories 
      ADD COLUMN is_transfer BOOLEAN DEFAULT 0
    `);
    console.log("✓ Added is_transfer column to categories");
  } else {
    console.log("✓ is_transfer column already exists in categories");
  }

  // Step 2: Add transfer_linked_transaction_id to transactions
  console.log("\nAdding transfer_linked_transaction_id to transactions...");
  const txnTableInfo = db.prepare("PRAGMA table_info(transactions)").all();
  const hasTxnLinkColumn = txnTableInfo.some(
    (col) => col.name === "transfer_linked_transaction_id"
  );

  if (!hasTxnLinkColumn) {
    db.exec(`
      ALTER TABLE transactions 
      ADD COLUMN transfer_linked_transaction_id TEXT REFERENCES transactions(id)
    `);
    console.log("✓ Added transfer_linked_transaction_id to transactions");
  } else {
    console.log("✓ transfer_linked_transaction_id already exists");
  }

  // Step 3: Create "Credit Card Payment" category if it doesn't exist
  console.log("\nCreating Credit Card Payment category...");
  const existingCategory = db
    .prepare("SELECT * FROM categories WHERE name = ?")
    .get("Credit Card Payment");

  if (!existingCategory) {
    const categoryId = uuidv4();
    db.prepare(
      `
      INSERT INTO categories (id, name, allocated_amount, is_transfer)
      VALUES (?, ?, ?, ?)
    `
    ).run(categoryId, "Credit Card Payment", 0, 1);
    console.log(
      "✓ Created 'Credit Card Payment' category with is_transfer=true"
    );
  } else {
    // Update existing category to be a transfer type
    db.prepare(
      `
      UPDATE categories 
      SET is_transfer = 1
      WHERE id = ?
    `
    ).run(existingCategory.id);
    console.log(
      "✓ Updated existing 'Credit Card Payment' category to is_transfer=true"
    );
  }

  // Step 4: Create index for transfer lookups
  console.log("\nCreating indexes...");
  try {
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_transactions_transfer_link 
      ON transactions(transfer_linked_transaction_id)
    `);
    console.log("✓ Created index on transfer_linked_transaction_id");
  } catch (err) {
    console.log("✓ Index already exists");
  }

  db.exec("COMMIT");

  console.log("\n✅ Transfer support migration completed successfully!\n");
  console.log("Summary:");
  console.log("  - Added is_transfer flag to budget categories");
  console.log("  - Added transfer linking to transactions");
  console.log("  - Created/updated Credit Card Payment category");
  console.log("  - Created performance indexes");
  console.log("\nYou can now:");
  console.log("  1. Mark transactions as credit card payments");
  console.log("  2. Link payments between accounts");
  console.log("  3. Track accurate account balances without double-counting");
} catch (error) {
  db.exec("ROLLBACK");
  console.error("\n❌ Migration failed:", error.message);
  console.error(error.stack);
  process.exit(1);
} finally {
  db.close();
}
