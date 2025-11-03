const express = require("express");
const cors = require("cors");
const db = require("./database");
const { v4: uuidv4 } = require("uuid");
const { parseCSV } = require("./parsers/registry");
const { parseWithMapping } = require("./parsers/mapping-parser");

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.text()); // For CSV text uploads

// ============================================================================
// TRANSACTIONS
// ============================================================================

// Get all transactions
app.get("/api/transactions", (req, res) => {
  try {
    const { start, end, category, source, type } = req.query;

    let query = "SELECT * FROM transactions WHERE 1=1";
    const params = [];

    if (start) {
      query += " AND date >= ?";
      params.push(start);
    }
    if (end) {
      query += " AND date <= ?";
      params.push(end);
    }
    if (category) {
      query += " AND category_id = ?";
      params.push(category);
    }
    if (source) {
      query += " AND source = ?";
      params.push(source);
    }
    if (type) {
      query += " AND type = ?";
      params.push(type);
    }

    query += " ORDER BY date DESC";

    const transactions = db.prepare(query).all(...params);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single transaction
app.get("/api/transactions/:id", (req, res) => {
  try {
    const transaction = db
      .prepare("SELECT * FROM transactions WHERE id = ?")
      .get(req.params.id);
    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    res.json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create transaction
app.post("/api/transactions", (req, res) => {
  try {
    const { date, description, amount, type, category_id, source } = req.body;
    const id = uuidv4();

    const stmt = db.prepare(`
      INSERT INTO transactions (id, date, description, amount, type, category_id, source)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, date, description, amount, type, category_id || null, source);

    const transaction = db
      .prepare("SELECT * FROM transactions WHERE id = ?")
      .get(id);
    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update transaction
app.put("/api/transactions/:id", (req, res) => {
  try {
    const { description, amount, type, category_id } = req.body;

    const stmt = db.prepare(`
      UPDATE transactions 
      SET description = COALESCE(?, description),
          amount = COALESCE(?, amount),
          type = COALESCE(?, type),
          category_id = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const result = stmt.run(
      description,
      amount,
      type,
      category_id,
      req.params.id
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    const transaction = db
      .prepare("SELECT * FROM transactions WHERE id = ?")
      .get(req.params.id);
    res.json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete transaction
app.delete("/api/transactions/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM transactions WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete ALL transactions
app.delete("/api/transactions", (req, res) => {
  try {
    const result = db.prepare("DELETE FROM transactions").run();

    res.json({
      success: true,
      deleted: result.changes,
      message: `Deleted ${result.changes} transactions`,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Preview CSV (parse headers and first few rows)
app.post("/api/transactions/preview", (req, res) => {
  try {
    const { csvText } = req.body;

    if (!csvText) {
      return res.status(400).json({ error: "csvText is required" });
    }

    // Parse CSV rows
    const lines = csvText.trim().split("\n");
    if (lines.length < 2) {
      return res.status(400).json({
        error: "CSV must have at least a header row and one data row",
      });
    }

    // Parse headers
    const headerLine = lines[0];
    const headers = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < headerLine.length; i++) {
      const char = headerLine[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        headers.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    headers.push(current.trim());

    // Parse first 5 data rows for preview
    const previewRows = [];
    for (let i = 1; i < Math.min(6, lines.length); i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = [];
      current = "";
      inQuotes = false;

      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          values.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      previewRows.push(values);
    }

    res.json({
      headers,
      previewRows,
      totalRows: lines.length - 1, // Exclude header
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Import CSV
app.post("/api/transactions/import", (req, res) => {
  try {
    const { csvText, sourceId } = req.body;

    if (!csvText || !sourceId) {
      return res
        .status(400)
        .json({ error: "csvText and sourceId are required" });
    }

    let parsed;

    // Check if there's a saved mapping for this source
    const mapping = db
      .prepare("SELECT * FROM source_mappings WHERE source_id = ?")
      .get(sourceId);

    if (mapping) {
      console.log(
        `Using saved mapping for source ${sourceId}: ${mapping.name}`
      );
      // Use mapping-based parser
      parsed = parseWithMapping(csvText, mapping);
    } else {
      console.log(
        `No mapping found, using auto-detection for source ${sourceId}`
      );
      // Fall back to old parser detection system
      parsed = parseCSV(csvText, sourceId);
    }

    const stmt = db.prepare(`
      INSERT INTO transactions (id, date, description, amount, type, source, notes, imported)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const insertMany = db.transaction((transactions) => {
      for (const txn of transactions) {
        const id = uuidv4();
        // Determine type: positive amount = debit (money in), negative = credit (money out)
        const type = txn.amount >= 0 ? "debit" : "credit";
        stmt.run(
          id,
          txn.date,
          txn.description,
          txn.amount,
          type,
          sourceId,
          txn.notes || null
        );
      }
    });

    insertMany(parsed);

    res.json({
      success: true,
      count: parsed.length,
      message: `Imported ${parsed.length} transactions`,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// CATEGORIES
// ============================================================================

// Helper: Build hierarchical category tree
function buildCategoryHierarchy(flatCategories) {
  const map = new Map();
  const roots = [];

  // First pass: create map
  flatCategories.forEach((cat) => {
    map.set(cat.id, { ...cat, subcategories: [] });
  });

  // Second pass: build tree
  flatCategories.forEach((cat) => {
    const node = map.get(cat.id);
    if (cat.parent_id) {
      const parent = map.get(cat.parent_id);
      if (parent) {
        parent.subcategories.push(node);
      } else {
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  return roots;
}

// Get all categories
app.get("/api/categories", (req, res) => {
  try {
    const flat = req.query.flat === "true";

    const categories = db
      .prepare("SELECT * FROM categories ORDER BY name")
      .all();

    if (flat) {
      res.json(categories);
    } else {
      const hierarchical = buildCategoryHierarchy(categories);
      res.json(hierarchical);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create category
app.post("/api/categories", (req, res) => {
  try {
    const { name, allocated_amount, color, parent_id } = req.body;
    const id = req.body.id || name.toLowerCase().replace(/\s+/g, "-");

    // Validate parent_id if provided
    if (parent_id) {
      const parent = db
        .prepare("SELECT id FROM categories WHERE id = ?")
        .get(parent_id);
      if (!parent) {
        return res.status(400).json({ error: "Parent category not found" });
      }
    }

    const stmt = db.prepare(`
      INSERT INTO categories (id, name, allocated_amount, color, parent_id)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      name,
      allocated_amount || 0,
      color || "#757575",
      parent_id || null
    );

    const category = db
      .prepare("SELECT * FROM categories WHERE id = ?")
      .get(id);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update category
app.put("/api/categories/:id", (req, res) => {
  try {
    const { name, allocated_amount, color, parent_id } = req.body;

    // Validate parent_id if provided
    if (parent_id) {
      const parent = db
        .prepare("SELECT id FROM categories WHERE id = ?")
        .get(parent_id);
      if (!parent) {
        return res.status(400).json({ error: "Parent category not found" });
      }
      // Prevent circular reference
      if (parent_id === req.params.id) {
        return res
          .status(400)
          .json({ error: "Category cannot be its own parent" });
      }
    }

    const stmt = db.prepare(`
      UPDATE categories 
      SET name = COALESCE(?, name),
          allocated_amount = COALESCE(?, allocated_amount),
          color = COALESCE(?, color),
          parent_id = ?
      WHERE id = ?
    `);

    const result = stmt.run(
      name,
      allocated_amount,
      color,
      parent_id !== undefined ? parent_id : null,
      req.params.id
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    const category = db
      .prepare("SELECT * FROM categories WHERE id = ?")
      .get(req.params.id);
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete category
app.delete("/api/categories/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM categories WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// ANALYTICS
// ============================================================================

// Get spending by category (Budget + Tags model)
app.get("/api/analytics/by-category", (req, res) => {
  try {
    const { month } = req.query;

    let dateFilter = "";
    if (month) {
      dateFilter = `AND t.date LIKE '${month}%'`;
    }

    // Budget + Tags model: For parent categories, include spending from both
    // the parent and all child tags
    const stats = db
      .prepare(
        `
      SELECT 
        parent.id as category_id,
        parent.name as category_name,
        parent.allocated_amount as allocated,
        parent.color,
        parent.exclude_from_budget,
        COALESCE(SUM(ABS(CASE WHEN t.type = 'credit' THEN t.amount ELSE 0 END)), 0) as spent,
        (parent.allocated_amount - COALESCE(SUM(ABS(CASE WHEN t.type = 'credit' THEN t.amount ELSE 0 END)), 0)) as remaining,
        CASE 
          WHEN parent.allocated_amount > 0 
          THEN (COALESCE(SUM(ABS(CASE WHEN t.type = 'credit' THEN t.amount ELSE 0 END)), 0) / parent.allocated_amount * 100)
          ELSE 0
        END as percentage_used
      FROM categories parent
      LEFT JOIN categories child ON child.parent_id = parent.id OR child.id = parent.id
      LEFT JOIN transactions t ON t.category_id = child.id ${dateFilter}
      WHERE parent.parent_id IS NULL
      GROUP BY parent.id
      ORDER BY spent DESC
    `
      )
      .all();

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get cash flow summary
app.get("/api/analytics/cash-flow", (req, res) => {
  try {
    const { start, end } = req.query;

    let dateFilter = "WHERE 1=1";
    const params = [];

    if (start) {
      dateFilter += " AND date >= ?";
      params.push(start);
    }
    if (end) {
      dateFilter += " AND date <= ?";
      params.push(end);
    }

    const summary = db
      .prepare(
        `
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END), 0) as total_debits,
        COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) as total_credits,
        COALESCE(SUM(CASE WHEN type = 'debit' THEN amount ELSE -amount END), 0) as net_flow
      FROM transactions
      ${dateFilter}
    `
      )
      .get(...params);

    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get monthly trends
app.get("/api/analytics/monthly-trends", (req, res) => {
  try {
    const trends = db
      .prepare(
        `
      SELECT 
        substr(date, 1, 7) as month,
        COALESCE(SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) as expenses
      FROM transactions
      GROUP BY substr(date, 1, 7)
      ORDER BY month DESC
      LIMIT 12
    `
      )
      .all();

    res.json(trends);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// SOURCE COLUMN MAPPINGS
// ============================================================================

// Get mapping for a source
app.get("/api/sources/:sourceId/mapping", (req, res) => {
  try {
    const mapping = db
      .prepare("SELECT * FROM source_mappings WHERE source_id = ?")
      .get(req.params.sourceId);

    if (!mapping) {
      return res
        .status(404)
        .json({ error: "No mapping found for this source" });
    }

    res.json(mapping);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create or update mapping for a source
app.post("/api/sources/:sourceId/mapping", (req, res) => {
  try {
    const { sourceId } = req.params;
    const {
      name,
      date_column,
      description_column,
      amount_format,
      amount_column,
      debit_column,
      credit_column,
      date_format,
      reverse_sign,
    } = req.body;

    // Validate required fields
    if (!date_column || !description_column || !amount_format) {
      return res.status(400).json({
        error:
          "date_column, description_column, and amount_format are required",
      });
    }

    // Validate amount_format specific fields
    if (amount_format === "single" && !amount_column) {
      return res.status(400).json({
        error: "amount_column is required when amount_format is 'single'",
      });
    }

    if (amount_format === "split" && (!debit_column || !credit_column)) {
      return res.status(400).json({
        error:
          "debit_column and credit_column are required when amount_format is 'split'",
      });
    }

    // Check if mapping already exists
    const existing = db
      .prepare("SELECT id FROM source_mappings WHERE source_id = ?")
      .get(sourceId);

    let mapping;
    if (existing) {
      // Update existing mapping
      const stmt = db.prepare(`
        UPDATE source_mappings
        SET name = ?,
            date_column = ?,
            description_column = ?,
            amount_format = ?,
            amount_column = ?,
            debit_column = ?,
            credit_column = ?,
            date_format = ?,
            reverse_sign = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE source_id = ?
      `);

      stmt.run(
        name || null,
        date_column,
        description_column,
        amount_format,
        amount_column || null,
        debit_column || null,
        credit_column || null,
        date_format || "MM/DD/YYYY",
        reverse_sign ? 1 : 0,
        sourceId
      );

      mapping = db
        .prepare("SELECT * FROM source_mappings WHERE source_id = ?")
        .get(sourceId);
    } else {
      // Create new mapping
      const id = uuidv4();
      const stmt = db.prepare(`
        INSERT INTO source_mappings (
          id, source_id, name, date_column, description_column,
          amount_format, amount_column, debit_column, credit_column, date_format, reverse_sign
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        id,
        sourceId,
        name || null,
        date_column,
        description_column,
        amount_format,
        amount_column || null,
        debit_column || null,
        credit_column || null,
        date_format || "MM/DD/YYYY",
        reverse_sign ? 1 : 0
      );

      mapping = db
        .prepare("SELECT * FROM source_mappings WHERE id = ?")
        .get(id);
    }

    res.json(mapping);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete mapping for a source
app.delete("/api/sources/:sourceId/mapping", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM source_mappings WHERE source_id = ?")
      .run(req.params.sourceId);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Mapping not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// SOURCES
// ============================================================================

// Get all sources
app.get("/api/sources", (req, res) => {
  try {
    const sources = db.prepare("SELECT * FROM sources ORDER BY name").all();
    res.json(sources);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create source
app.post("/api/sources", (req, res) => {
  try {
    const { name, type, parser_name } = req.body;
    const id = uuidv4();

    const stmt = db.prepare(`
      INSERT INTO sources (id, name, type, parser_name)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(id, name, type, parser_name || null);

    const source = db.prepare("SELECT * FROM sources WHERE id = ?").get(id);
    res.status(201).json(source);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// CREDIT CARD HEALTH / RECONCILIATION
// ============================================================================

// Get credit card health by source
app.get("/api/credit-health", (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = "";
    const params = [];

    if (start_date) {
      dateFilter += " AND t.date >= ?";
      params.push(start_date);
    }
    if (end_date) {
      dateFilter += " AND t.date <= ?";
      params.push(end_date);
    }

    const query = `
      SELECT 
        t.source,
        s.name as source_name,
        s.type as source_type,
        SUM(CASE 
          WHEN t.type = 'credit' 
            AND (c.name != 'Credit Card Payment' AND c.name != 'Transfer') 
          THEN ABS(t.amount) 
          ELSE 0 
        END) as total_charges,
        SUM(CASE 
          WHEN c.name = 'Credit Card Payment' 
          THEN ABS(t.amount) 
          ELSE 0 
        END) as total_payments,
        SUM(CASE 
          WHEN c.name = 'Interest & Fees' 
          THEN ABS(t.amount) 
          ELSE 0 
        END) as total_interest,
        COUNT(CASE 
          WHEN t.type = 'credit' 
            AND (c.name != 'Credit Card Payment' AND c.name != 'Transfer') 
          THEN 1 
        END) as charge_count,
        COUNT(CASE 
          WHEN c.name = 'Credit Card Payment' 
          THEN 1 
        END) as payment_count
      FROM transactions t
      LEFT JOIN sources s ON t.source = s.id
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE 1=1 ${dateFilter}
      GROUP BY t.source, s.name, s.type
      HAVING total_charges > 0 OR total_payments > 0
      ORDER BY s.name
    `;

    const health = db.prepare(query).all(...params);

    // Calculate derived metrics
    const healthWithMetrics = health.map((h) => ({
      ...h,
      net_change: h.total_charges - h.total_payments,
      paid_in_full: h.total_payments >= h.total_charges,
      payment_rate:
        h.total_charges > 0
          ? ((h.total_payments / h.total_charges) * 100).toFixed(1)
          : 0,
    }));

    res.json(healthWithMetrics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get credit card health summary
app.get("/api/credit-health/summary", (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = "";
    const params = [];

    if (start_date) {
      dateFilter += " AND t.date >= ?";
      params.push(start_date);
    }
    if (end_date) {
      dateFilter += " AND t.date <= ?";
      params.push(end_date);
    }

    const query = `
      SELECT 
        SUM(CASE 
          WHEN t.type = 'credit' 
            AND (c.name != 'Credit Card Payment' AND c.name != 'Transfer') 
          THEN ABS(t.amount) 
          ELSE 0 
        END) as total_charges,
        SUM(CASE 
          WHEN c.name = 'Credit Card Payment' 
          THEN ABS(t.amount) 
          ELSE 0 
        END) as total_payments,
        SUM(CASE 
          WHEN c.name = 'Interest & Fees' 
          THEN ABS(t.amount) 
          ELSE 0 
        END) as total_interest,
        COUNT(DISTINCT t.source) as active_sources
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE 1=1 ${dateFilter}
    `;

    const summary = db.prepare(query).get(...params);

    res.json({
      ...summary,
      net_debt: summary.total_charges - summary.total_payments,
      payment_rate:
        summary.total_charges > 0
          ? ((summary.total_payments / summary.total_charges) * 100).toFixed(1)
          : 0,
      carrying_balance: summary.total_payments < summary.total_charges,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// TRANSACTION RULES (Auto-categorization)
// ============================================================================

// Helper: Apply rules to a transaction description
function findMatchingRule(description, sourceId = null) {
  const rules = db
    .prepare(
      `
    SELECT * FROM transaction_rules 
    WHERE (source_id IS NULL OR source_id = ?)
    ORDER BY priority DESC, created_at DESC
  `
    )
    .all(sourceId);

  for (const rule of rules) {
    const descUpper = description.toUpperCase();
    const patternUpper = rule.pattern.toUpperCase();

    let matches = false;
    switch (rule.match_type) {
      case "exact":
        matches = descUpper === patternUpper;
        break;
      case "starts_with":
        matches = descUpper.startsWith(patternUpper);
        break;
      case "contains":
        matches = descUpper.includes(patternUpper);
        break;
    }

    if (matches) {
      return rule;
    }
  }

  return null;
}

// Get all rules
app.get("/api/rules", (req, res) => {
  try {
    const rules = db
      .prepare(
        `
      SELECT r.*, c.name as category_name, s.name as source_name
      FROM transaction_rules r
      LEFT JOIN categories c ON r.category_id = c.id
      LEFT JOIN sources s ON r.source_id = s.id
      ORDER BY r.priority DESC, r.created_at DESC
    `
      )
      .all();
    res.json(rules);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create rule
app.post("/api/rules", (req, res) => {
  try {
    const { pattern, match_type, category_id, source_id, priority } = req.body;

    if (!pattern || !match_type || !category_id) {
      return res
        .status(400)
        .json({ error: "pattern, match_type, and category_id are required" });
    }

    if (!["contains", "starts_with", "exact"].includes(match_type)) {
      return res
        .status(400)
        .json({ error: "match_type must be contains, starts_with, or exact" });
    }

    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO transaction_rules (id, pattern, match_type, category_id, source_id, priority)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      pattern,
      match_type,
      category_id,
      source_id || null,
      priority || 0
    );

    const rule = db
      .prepare("SELECT * FROM transaction_rules WHERE id = ?")
      .get(id);
    res.json(rule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update rule
app.put("/api/rules/:id", (req, res) => {
  try {
    const { pattern, match_type, category_id, source_id, priority } = req.body;

    const stmt = db.prepare(`
      UPDATE transaction_rules 
      SET pattern = COALESCE(?, pattern),
          match_type = COALESCE(?, match_type),
          category_id = COALESCE(?, category_id),
          source_id = ?,
          priority = COALESCE(?, priority)
      WHERE id = ?
    `);

    const result = stmt.run(
      pattern,
      match_type,
      category_id,
      source_id !== undefined ? source_id : null,
      priority,
      req.params.id
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "Rule not found" });
    }

    const rule = db
      .prepare("SELECT * FROM transaction_rules WHERE id = ?")
      .get(req.params.id);
    res.json(rule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete rule
app.delete("/api/rules/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM transaction_rules WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Rule not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Apply rules to uncategorized transactions
app.post("/api/rules/apply", (req, res) => {
  try {
    const { source_id } = req.body;

    let query = `
      SELECT * FROM transactions 
      WHERE category_id IS NULL
    `;
    const params = [];

    if (source_id) {
      query += " AND source = ?";
      params.push(source_id);
    }

    const uncategorized = db.prepare(query).all(...params);

    const updateStmt = db.prepare(`
      UPDATE transactions 
      SET category_id = ?
      WHERE id = ?
    `);

    let categorized = 0;
    const applyRules = db.transaction(() => {
      for (const txn of uncategorized) {
        const rule = findMatchingRule(txn.description, txn.source);
        if (rule) {
          updateStmt.run(rule.category_id, txn.id);
          categorized++;
        }
      }
    });

    applyRules();

    res.json({
      success: true,
      categorized,
      total: uncategorized.length,
      message: `Categorized ${categorized} of ${uncategorized.length} transactions`,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Suggest category for a transaction (without saving)
app.post("/api/rules/suggest", (req, res) => {
  try {
    const { description, source_id } = req.body;

    if (!description) {
      return res.status(400).json({ error: "description is required" });
    }

    const rule = findMatchingRule(description, source_id);

    if (rule) {
      const category = db
        .prepare("SELECT * FROM categories WHERE id = ?")
        .get(rule.category_id);
      res.json({
        matched: true,
        rule: {
          id: rule.id,
          pattern: rule.pattern,
          match_type: rule.match_type,
        },
        category,
      });
    } else {
      res.json({ matched: false });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// TAGS
// ============================================================================

// Get all tags
app.get("/api/tags", (req, res) => {
  try {
    const tags = db.prepare("SELECT * FROM tags ORDER BY name").all();
    res.json(tags);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create tag
app.post("/api/tags", (req, res) => {
  try {
    const { name, color } = req.body;

    if (!name) {
      return res.status(400).json({ error: "name is required" });
    }

    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO tags (id, name, color)
      VALUES (?, ?, ?)
    `);

    stmt.run(id, name, color || "#757575");

    const tag = db.prepare("SELECT * FROM tags WHERE id = ?").get(id);
    res.status(201).json(tag);
  } catch (error) {
    if (error.message.includes("UNIQUE")) {
      return res.status(400).json({ error: "Tag name already exists" });
    }
    res.status(500).json({ error: error.message });
  }
});

// Delete tag
app.delete("/api/tags/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM tags WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Tag not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get tags for a transaction
app.get("/api/transactions/:transactionId/tags", (req, res) => {
  try {
    const tags = db
      .prepare(
        `
      SELECT t.*
      FROM tags t
      INNER JOIN transaction_tags tt ON t.id = tt.tag_id
      WHERE tt.transaction_id = ?
      ORDER BY t.name
    `
      )
      .all(req.params.transactionId);

    res.json(tags);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add tag to transaction
app.post("/api/transactions/:transactionId/tags/:tagId", (req, res) => {
  try {
    const { transactionId, tagId } = req.params;

    // Check if already exists
    const existing = db
      .prepare(
        "SELECT * FROM transaction_tags WHERE transaction_id = ? AND tag_id = ?"
      )
      .get(transactionId, tagId);

    if (existing) {
      return res
        .status(200)
        .json({ success: true, message: "Tag already added" });
    }

    db.prepare(
      `
      INSERT INTO transaction_tags (transaction_id, tag_id)
      VALUES (?, ?)
    `
    ).run(transactionId, tagId);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove tag from transaction
app.delete("/api/transactions/:transactionId/tags/:tagId", (req, res) => {
  try {
    const { transactionId, tagId } = req.params;

    const result = db
      .prepare(
        "DELETE FROM transaction_tags WHERE transaction_id = ? AND tag_id = ?"
      )
      .run(transactionId, tagId);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Tag association not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// SERVER
// ============================================================================

app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ API endpoints available at http://localhost:${PORT}/api`);
});
