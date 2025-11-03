/**
 * Generic CSV Parser using Column Mappings
 *
 * Parses CSV files based on user-defined column mappings,
 * eliminating the need for bank-specific parsers.
 */

/**
 * Parse CSV using a column mapping
 * @param {string} csvText - Raw CSV text
 * @param {object} mapping - Column mapping configuration
 * @returns {Array} Array of normalized transactions
 */
function parseWithMapping(csvText, mapping) {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    throw new Error("CSV must have at least a header row and one data row");
  }

  const headers = rows[0];
  const transactions = [];

  // Find column indices
  const dateIdx = headers.indexOf(mapping.date_column);
  const descIdx = headers.indexOf(mapping.description_column);

  if (dateIdx === -1 || descIdx === -1) {
    throw new Error(
      `Required columns not found. Looking for: ${mapping.date_column}, ${mapping.description_column}`
    );
  }

  // Process each data row
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || row.every((cell) => !cell)) continue;

    try {
      // Parse date
      const dateStr = row[dateIdx];
      if (!dateStr) continue;
      const date = parseDate(dateStr, mapping.date_format);

      // Parse description
      const description = row[descIdx] || "Unknown";

      // Parse amount based on format
      let amount = 0;
      if (mapping.amount_format === "single") {
        // Single column: positive = income (debit), negative = expense (credit)
        const amountIdx = headers.indexOf(mapping.amount_column);
        if (amountIdx === -1) {
          throw new Error(`Amount column not found: ${mapping.amount_column}`);
        }
        amount = parseFloat(row[amountIdx]) || 0;

        // Reverse sign if needed (for banks like Amex that use opposite convention)
        if (mapping.reverse_sign) {
          amount = -amount;
        }
      } else if (mapping.amount_format === "split") {
        // Split columns: debit (money out), credit (money in)
        const debitIdx = headers.indexOf(mapping.debit_column);
        const creditIdx = headers.indexOf(mapping.credit_column);

        if (debitIdx === -1 || creditIdx === -1) {
          throw new Error(
            `Debit/Credit columns not found: ${mapping.debit_column}, ${mapping.credit_column}`
          );
        }

        const debit = parseFloat(row[debitIdx]) || 0;
        const credit = parseFloat(row[creditIdx]) || 0;

        // Debit (money out) = negative amount
        // Credit (money in) = positive amount
        if (debit > 0) {
          amount = -Math.abs(debit);
        } else if (credit !== 0) {
          amount = Math.abs(credit);
        }
      }

      // Skip rows with zero amount
      if (amount === 0) continue;

      transactions.push({
        date: date,
        description: description.trim(),
        amount: amount,
        notes: `Imported using ${mapping.name || "custom mapping"}`,
      });
    } catch (err) {
      console.warn(`Skipping row ${i}: ${err.message}`);
      continue;
    }
  }

  return transactions;
}

/**
 * Parse date string according to format
 */
function parseDate(dateStr, format) {
  // Remove quotes and trim
  dateStr = dateStr.replace(/"/g, "").trim();

  let year, month, day;

  if (format === "MM/DD/YYYY") {
    const parts = dateStr.split("/");
    if (parts.length !== 3) throw new Error(`Invalid date: ${dateStr}`);
    [month, day, year] = parts;
  } else if (format === "DD/MM/YYYY") {
    const parts = dateStr.split("/");
    if (parts.length !== 3) throw new Error(`Invalid date: ${dateStr}`);
    [day, month, year] = parts;
  } else if (format === "YYYY-MM-DD") {
    const parts = dateStr.split("-");
    if (parts.length !== 3) throw new Error(`Invalid date: ${dateStr}`);
    [year, month, day] = parts;
  } else {
    // Default to MM/DD/YYYY
    const parts = dateStr.split("/");
    if (parts.length !== 3) throw new Error(`Invalid date: ${dateStr}`);
    [month, day, year] = parts;
  }

  // Pad with zeros
  month = month.padStart(2, "0");
  day = day.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Parse CSV text into rows, handling quoted multi-line fields
 */
function parseCSVRows(csvText) {
  const rows = [];
  const lines = csvText.split("\n");
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;
  let lineIdx = 0;

  while (lineIdx < lines.length) {
    const line = lines[lineIdx];

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          // Escaped quote
          currentField += '"';
          i++; // Skip next quote
        } else {
          // Toggle quote state
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        // End of field
        currentRow.push(currentField.trim());
        currentField = "";
      } else {
        currentField += char;
      }
    }

    // End of line
    if (inQuotes) {
      // Multi-line field continues
      currentField += "\n";
      lineIdx++;
    } else {
      // End of row
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      lineIdx++;
    }
  }

  return rows;
}

module.exports = {
  parseWithMapping,
};
