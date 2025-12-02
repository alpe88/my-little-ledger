const Database = require("better-sqlite3");
const path = require("path");
const db = new Database(path.join(__dirname, "../budget.db"));

console.log("Starting database wipe (keeping sources)...");

try {
  // Delete all data except sources
  db.exec(`
    DELETE FROM transaction_rules;
    DELETE FROM transactions;
    DELETE FROM categories;
  `);

  console.log("✓ Deleted transaction_rules");
  console.log("✓ Deleted transactions");
  console.log("✓ Deleted categories");
  console.log("✓ Sources table preserved");

  console.log("\n✓ Database wipe completed successfully");
  console.log(
    "Run your app to re-seed default categories with the new Budget + Tags model"
  );
} catch (error) {
  console.error("Wipe failed:", error.message);
} finally {
  db.close();
}


