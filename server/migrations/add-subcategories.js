/**
 * Migration: Add subcategories support
 * Adds parent_id column to categories table
 */

const Database = require("better-sqlite3");
const path = require("path");

function runMigration() {
  const db = new Database(path.join(__dirname, "../budget.db"));

  console.log("Starting subcategories migration...");

  try {
    // Check if parent_id column already exists
    const tableInfo = db.pragma("table_info(categories)");
    const hasParentId = tableInfo.some((col) => col.name === "parent_id");

    if (hasParentId) {
      console.log("✓ parent_id column already exists, skipping migration");
      db.close();
      return;
    }

    // Add parent_id column
    db.exec(`
      ALTER TABLE categories 
      ADD COLUMN parent_id TEXT REFERENCES categories(id);
    `);
    console.log("✓ Added parent_id column to categories table");

    // Create index for performance
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_categories_parent 
      ON categories(parent_id);
    `);
    console.log("✓ Created index on parent_id");

    // Optional: Add some default subcategories
    const addDefaultSubcategories = process.argv.includes("--with-defaults");

    if (addDefaultSubcategories) {
      const subcategories = [
        // Housing subcategories
        ["housing-mortgage", "Mortgage", 0, "housing"],
        ["housing-rent", "Rent", 0, "housing"],
        ["housing-hoa", "HOA Fees", 0, "housing"],
        ["housing-insurance", "Home Insurance", 0, "housing"],
        ["housing-tax", "Property Tax", 0, "housing"],

        // Utilities subcategories
        ["utilities-electric", "Electricity", 0, "utilities"],
        ["utilities-water", "Water", 0, "utilities"],
        ["utilities-gas", "Gas", 0, "utilities"],
        ["utilities-internet", "Internet", 0, "utilities"],
        ["utilities-phone", "Phone", 0, "utilities"],

        // Transportation subcategories
        ["transportation-gas", "Gas", 0, "transportation"],
        ["transportation-insurance", "Car Insurance", 0, "transportation"],
        ["transportation-maintenance", "Maintenance", 0, "transportation"],
        ["transportation-transit", "Public Transit", 0, "transportation"],

        // Entertainment subcategories
        ["entertainment-streaming", "Streaming Services", 0, "entertainment"],
        ["entertainment-movies", "Movies", 0, "entertainment"],
        ["entertainment-hobbies", "Hobbies", 0, "entertainment"],

        // Dining subcategories
        ["dining-restaurants", "Restaurants", 0, "dining"],
        ["dining-fastfood", "Fast Food", 0, "dining"],
        ["dining-coffee", "Coffee Shops", 0, "dining"],
      ];

      const insert = db.prepare(`
        INSERT INTO categories (id, name, allocated_amount, parent_id)
        VALUES (?, ?, ?, ?)
      `);

      const insertMany = db.transaction((subs) => {
        for (const [id, name, amount, parentId] of subs) {
          // Check if parent exists
          const parent = db
            .prepare("SELECT id FROM categories WHERE id = ?")
            .get(parentId);
          if (parent) {
            insert.run(id, name, amount, parentId);
          }
        }
      });

      insertMany(subcategories);
      console.log("✓ Added default subcategories");
    }

    console.log("✓ Migration completed successfully");
  } catch (error) {
    console.error("✗ Migration failed:", error.message);
    throw error;
  } finally {
    db.close();
  }
}

// Run migration if called directly
if (require.main === module) {
  runMigration();
}

module.exports = { runMigration };


