import type { CSVPreview, ColumnMapping } from "../types/budget";

export interface ParsedCsvTransaction {
  date: string;
  description: string;
  amount: number;
  notes?: string;
}

export function previewCSV(csvText: string): CSVPreview {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    throw new Error("CSV must have at least a header row and one data row");
  }

  const [headers, ...dataRows] = rows;

  return {
    headers,
    previewRows: dataRows.slice(0, 5),
    totalRows: dataRows.length,
  };
}

export function parseWithMapping(
  csvText: string,
  mapping: ColumnMapping
): ParsedCsvTransaction[] {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    throw new Error("CSV must have at least a header row and one data row");
  }

  const headers = rows[0];
  const dateIdx = getColumnIndex(headers, mapping.date_column);
  const descriptionIdx = getColumnIndex(headers, mapping.description_column);

  return rows
    .slice(1)
    .map((row) => parseMappedRow(row, headers, mapping, dateIdx, descriptionIdx))
    .filter((transaction): transaction is ParsedCsvTransaction => transaction !== null);
}

export function parseCSVRows(csvText: string): string[][] {
  const normalizedText = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalizedText) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let isInQuotes = false;

  for (let idx = 0; idx < normalizedText.length; idx += 1) {
    const char = normalizedText[idx];
    const nextChar = normalizedText[idx + 1];

    if (char === '"') {
      if (isInQuotes && nextChar === '"') {
        currentField += '"';
        idx += 1;
      } else {
        isInQuotes = !isInQuotes;
      }
      continue;
    }

    if (char === "," && !isInQuotes) {
      currentRow.push(currentField.trim());
      currentField = "";
      continue;
    }

    if (char === "\n" && !isInQuotes) {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      continue;
    }

    currentField += char;
  }

  currentRow.push(currentField.trim());
  rows.push(currentRow);

  return rows.filter((row) => row.some((cell) => cell.length > 0));
}

function parseMappedRow(
  row: string[],
  headers: string[],
  mapping: ColumnMapping,
  dateIdx: number,
  descriptionIdx: number
): ParsedCsvTransaction | null {
  if (row.every((cell) => !cell)) return null;

  const dateValue = row[dateIdx];
  if (!dateValue) return null;

  const amount = parseAmount(row, headers, mapping);
  if (amount === 0) return null;

  return {
    date: parseDate(dateValue, mapping.date_format),
    description: (row[descriptionIdx] || "Unknown").trim(),
    amount,
    notes: `Imported using ${mapping.name || "custom mapping"}`,
  };
}

function parseAmount(row: string[], headers: string[], mapping: ColumnMapping) {
  if (mapping.amount_format === "single") {
    const amountIdx = getColumnIndex(headers, mapping.amount_column);
    const amount = parseCurrencyAmount(row[amountIdx]);
    return mapping.reverse_sign ? -amount : amount;
  }

  const debitIdx = getColumnIndex(headers, mapping.debit_column);
  const creditIdx = getColumnIndex(headers, mapping.credit_column);
  const debit = parseCurrencyAmount(row[debitIdx]);
  const credit = parseCurrencyAmount(row[creditIdx]);

  if (debit > 0) return -Math.abs(debit);
  if (credit !== 0) return Math.abs(credit);
  return 0;
}

function parseCurrencyAmount(value: string | undefined) {
  if (!value) return 0;

  const isParenthesizedNegative = value.includes("(") && value.includes(")");
  const normalized = value.replace(/[$,\s()]/g, "");
  const amount = Number(normalized);

  if (!Number.isFinite(amount)) return 0;
  return isParenthesizedNegative ? -Math.abs(amount) : amount;
}

function getColumnIndex(headers: string[], columnName: string | undefined) {
  if (!columnName) {
    throw new Error("Required CSV column is missing from the saved mapping");
  }

  const index = headers.indexOf(columnName);
  if (index === -1) {
    throw new Error(`Column not found in CSV: ${columnName}`);
  }

  return index;
}

function parseDate(dateValue: string, format: string) {
  const cleanValue = dateValue.replace(/"/g, "").trim();
  let year = "";
  let month = "";
  let day = "";

  if (format === "YYYY-MM-DD") {
    [year, month, day] = cleanValue.split("-");
  } else if (format === "DD/MM/YYYY") {
    [day, month, year] = cleanValue.split("/");
  } else {
    [month, day, year] = cleanValue.split("/");
  }

  if (!year || !month || !day) {
    throw new Error(`Invalid date: ${dateValue}`);
  }

  return `${year.padStart(4, "20")}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}
