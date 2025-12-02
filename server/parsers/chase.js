/**
 * Chase Credit Card CSV Parser
 *
 * Expected format:
 * Transaction Date,Post Date,Description,Category,Type,Amount,Memo
 */

const chaseParser = {
  name: "Chase Credit Card",

  /**
   * Detect if this is a Chase CSV based on headers
   */
  detect: (headers) => {
    return (
      headers.includes("Transaction Date") &&
      headers.includes("Post Date") &&
      headers.includes("Category")
    );
  },

  /**
   * Parse Chase CSV format
   */
  parse: (csvText) => {
    const lines = csvText.trim().split("\n");
    const headers = lines[0].split(",").map((h) => h.trim());

    const dateIdx = headers.indexOf("Transaction Date");
    const descIdx = headers.indexOf("Description");
    const amountIdx = headers.indexOf("Amount");
    const typeIdx = headers.indexOf("Type");

    const transactions = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = line.split(",").map((v) => v.trim());
      const amount = Math.abs(parseFloat(values[amountIdx]) || 0);
      const transactionType = values[typeIdx];

      // Chase uses "Sale" for charges (money out) and "Payment" for credits (money in)
      const type =
        transactionType === "Payment" || transactionType === "Return"
          ? "debit" // Money in
          : "credit"; // Money out

      transactions.push({
        date: values[dateIdx],
        description: values[descIdx],
        amount: amount,
        type: type,
      });
    }

    return transactions;
  },
};

module.exports = { chaseParser };


