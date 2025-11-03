const { chaseParser } = require("./chase");
const { amexParser } = require("./amex");
const { genericBankParser } = require("./generic-bank");

// Registry of all parsers
const parsers = [
  chaseParser,
  amexParser,
  genericBankParser,
  // Add more parsers here as you create them
];

/**
 * Detect which parser to use based on CSV headers
 */
const detectParser = (headers) => {
  for (const parser of parsers) {
    if (parser.detect(headers)) {
      return parser;
    }
  }
  return null;
};

/**
 * Parse CSV text using the appropriate parser
 */
const parseCSV = (csvText, sourceId) => {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) {
    throw new Error("CSV must have at least a header row and one data row");
  }

  const headers = lines[0].split(",").map((h) => h.trim());
  const parser = detectParser(headers);

  if (!parser) {
    throw new Error(
      `Unknown CSV format. Supported formats: ${parsers
        .map((p) => p.name)
        .join(", ")}`
    );
  }

  console.log(`Detected format: ${parser.name}`);
  return parser.parse(csvText);
};

/**
 * Register a new parser
 */
const registerParser = (parser) => {
  parsers.push(parser);
  console.log(`Registered parser: ${parser.name}`);
};

/**
 * Get list of available parsers
 */
const getAvailableParsers = () => {
  return parsers.map((p) => ({ name: p.name }));
};

module.exports = {
  parseCSV,
  detectParser,
  registerParser,
  getAvailableParsers,
};
