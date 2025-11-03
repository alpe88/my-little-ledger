/**
 * Generic Bank/Credit Card CSV Parser
 * Handles format: Status,Date,Description,Debit,Credit,Member Name
 */

const genericBankParser = {
  name: "Generic Bank (Debit/Credit)",

  detect(headers) {
    const lowerHeaders = headers.map((h) => h.toLowerCase());

    // Check for common patterns
    const hasStatus = lowerHeaders.includes("status");
    const hasDebitCredit =
      lowerHeaders.includes("debit") && lowerHeaders.includes("credit");
    const hasDescription = lowerHeaders.includes("description");

    return hasStatus && hasDebitCredit && hasDescription;
  },

  parse(csvText) {
    const lines = csvText.trim().split("\n");
    if (lines.length < 2) {
      throw new Error("CSV file is empty or invalid");
    }

    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));
    const transactions = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;

      // Parse CSV line (handles quoted fields)
      const values = parseCSVLine(line);

      const row = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx] || "";
      });

      // Skip if both debit and credit are empty/zero
      const debit = parseFloat(row["Debit"]) || 0;
      const credit = parseFloat(row["Credit"]) || 0;

      if (debit === 0 && credit === 0) continue;

      // Parse date (MM/DD/YYYY format)
      const dateParts = row["Date"].split("/");
      let date = new Date();
      if (dateParts.length === 3) {
        date = new Date(
          `${dateParts[2]}-${dateParts[0].padStart(
            2,
            "0"
          )}-${dateParts[1].padStart(2, "0")}`
        );
      }

      // Calculate amount (negative for debits/charges, positive for credits/payments)
      let amount = 0;
      if (debit > 0) {
        amount = -debit; // Money out (charge)
      } else if (credit !== 0) {
        amount = Math.abs(credit); // Money in (payment/refund) - use absolute value
      }

      transactions.push({
        date: date.toISOString().split("T")[0],
        description: row["Description"].trim(),
        amount: amount,
        notes: row["Member Name"] ? `Member: ${row["Member Name"]}` : "",
      });
    }

    return transactions;
  },
};

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

module.exports = { genericBankParser };
