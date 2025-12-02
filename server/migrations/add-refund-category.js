const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '../budget.db'));

console.log('Starting migration: add Refund/Return category...');

try {
  // Add "Refund/Return" category
  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (id, name, allocated_amount, color, parent_id, exclude_from_budget)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertCategory.run(
    'refund-return',
    'Refund/Return',
    0,
    '#9C27B0', // Purple
    null,
    1 // Exclude from budget
  );
  console.log('✓ Created category: Refund/Return (exclude_from_budget = 1)');

  console.log('✓ Migration completed successfully');
} catch (error) {
  console.error('Migration failed:', error.message);
} finally {
  db.close();
}



