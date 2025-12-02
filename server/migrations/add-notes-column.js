const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "../budget.db"));

console.log("Starting migration: add notes column to transactions table...");

try {
  // Check if column already exists
  const tableInfo = db.pragma("table_info(transactions)");
  const hasNotes = tableInfo.some((col) => col.name === "notes");

  if (hasNotes) {
    console.log("✓ Column 'notes' already exists. Skipping migration.");
  } else {
    db.exec(`
      ALTER TABLE transactions ADD COLUMN notes TEXT;
    `);
    console.log("✓ Added notes column to transactions table");
  }

  console.log("✓ Migration completed successfully");
} catch (error) {
  console.error("Migration failed:", error.message);
} finally {
  db.close();
}


