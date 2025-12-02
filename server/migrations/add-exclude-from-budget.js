const Database = require("better-sqlite3");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const db = new Database(path.join(__dirname, "../budget.db"));

console.log("Starting migration: add exclude_from_budget to categories...");

try {
  // Check if column already exists
  const tableInfo = db.pragma("table_info(categories)");
  const hasExcludeFromBudget = tableInfo.some(
    (col) => col.name === "exclude_from_budget"
  );

  if (!hasExcludeFromBudget) {
    db.exec(`
      ALTER TABLE categories ADD COLUMN exclude_from_budget BOOLEAN DEFAULT 0;
    `);
    console.log("✓ Added exclude_from_budget column to categories table");
  } else {
    console.log("✓ Column 'exclude_from_budget' already exists");
  }

  // Create special categories if they don't exist
  const existingCategories = db
    .prepare("SELECT name FROM categories")
    .all()
    .map((c) => c.name);

  const specialCategories = [
    {
      name: "Credit Card Payment",
      exclude_from_budget: 1,
      color: "#9E9E9E",
    },
    {
      name: "Transfer",
      exclude_from_budget: 1,
      color: "#9E9E9E",
    },
    {
      name: "Interest & Fees",
      exclude_from_budget: 0,
      color: "#F44336",
    },
  ];

  const insertStmt = db.prepare(`
    INSERT INTO categories (id, name, allocated_amount, color, exclude_from_budget, parent_id)
    VALUES (?, ?, 0, ?, ?, NULL)
  `);

  for (const cat of specialCategories) {
    if (!existingCategories.includes(cat.name)) {
      const id = uuidv4();
      insertStmt.run(id, cat.name, cat.color, cat.exclude_from_budget);
      console.log(`✓ Created category: ${cat.name}`);
    } else {
      console.log(`✓ Category '${cat.name}' already exists`);
    }
  }

  console.log("✓ Migration completed successfully");
} catch (error) {
  console.error("Migration failed:", error.message);
} finally {
  db.close();
}


