/**
 * American Express CSV Parser
 * Supports two formats:
 * 1. Simple: Date,Description,Card Member,Account #,Amount
 * 2. Extended: Date,Description,Card Member,Account #,Amount,Extended Details,Appears On Your Statement As,Address,City/State,Zip Code,Country,Reference,Category
 */

const amexParser = {
  name: "American Express",

  /**
   * Detect if this is an Amex CSV based on headers
   */
  detect: (headers) => {
    const lowerHeaders = headers.map((h) => h.toLowerCase());
    return (
      lowerHeaders.includes("card member") && lowerHeaders.includes("account #")
    );
  },

  /**
   * Parse Amex CSV format (handles both simple and extended formats)
   */
  parse: (csvText) => {
    const lines = csvText.trim().split("\n");
    if (lines.length < 2) {
      throw new Error("CSV file is empty or invalid");
    }

    const headers = lines[0].split(",").map((h) => h.trim());

    const dateIdx = headers.indexOf("Date");
    const descIdx = headers.indexOf("Description");
    const amountIdx = headers.indexOf("Amount");
    const cardMemberIdx = headers.indexOf("Card Member");
    const accountIdx = headers.indexOf("Account #");
    const categoryIdx = headers.indexOf("Category");

    const transactions = [];

    // Parse CSV with proper handling of quoted multi-line fields
    const rows = parseCSVRows(csvText);

    for (let i = 1; i < rows.length; i++) {
      const values = rows[i];
      if (!values || values.length === 0) continue;

      // Parse date from MM/DD/YYYY to YYYY-MM-DD
      const dateStr = values[dateIdx];
      if (!dateStr) continue;

      const dateParts = dateStr.split("/");
      let date = new Date();
      if (dateParts.length === 3) {
        date = new Date(
          `${dateParts[2]}-${dateParts[0].padStart(
            2,
            "0"
          )}-${dateParts[1].padStart(2, "0")}`
        );
      }

      // Parse amount
      // AMEX Format: positive = charge (expense), negative = payment (income)
      // Our System: negative = expense, positive = income
      // Solution: Invert the sign
      const rawAmount = parseFloat(values[amountIdx]) || 0;
      const amount = -rawAmount; // Invert: charges become negative, payments become positive

      // Build notes with available information
      let notes = `Card Member: ${values[cardMemberIdx]} | Account: ${values[accountIdx]}`;
      if (categoryIdx !== -1 && values[categoryIdx]) {
        notes += ` | AMEX Category: ${values[categoryIdx]}`;
      }

      transactions.push({
        date: date.toISOString().split("T")[0],
        description: values[descIdx].trim(),
        amount: amount, // Inverted sign for correct type detection
        notes: notes,
      });
    }

    return transactions;
  },
};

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

module.exports = { amexParser };
