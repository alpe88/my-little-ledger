import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTransactions } from "../hooks/use-transactions";
import { useSources } from "../hooks/use-sources";
import { useCategories } from "../hooks/use-categories";
import { transactionService } from "../services/transactions";
import type { Transaction, CSVPreview, ColumnMapping } from "../types/budget";

export const Route = createFileRoute("/import")({
  component: ImportTransactions,
});

function ImportTransactions() {
  const { importCSV, updateTransaction, deleteAllTransactions } = useTransactions();
  const { sources, createSource } = useSources();
  const { flatCategories } = useCategories();

  const [selectedSourceId, setSelectedSourceId] = useState<string>("");
  const [importing, setImporting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New source dialog
  const [showNewSourceDialog, setShowNewSourceDialog] = useState(false);
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceType, setNewSourceType] = useState<string>("credit_card");
  
  // Delete all dialog
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // CSV preview & mapping
  const [csvText, setCsvText] = useState<string>("");
  const [csvPreview, setCsvPreview] = useState<CSVPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [savedMapping, setSavedMapping] = useState<ColumnMapping | null>(null);
  
  // Column mapping form
  const [dateColumn, setDateColumn] = useState<string>("");
  const [descriptionColumn, setDescriptionColumn] = useState<string>("");
  const [amountFormat, setAmountFormat] = useState<"single" | "split">("split");
  const [amountColumn, setAmountColumn] = useState<string>("");
  const [debitColumn, setDebitColumn] = useState<string>("");
  const [creditColumn, setCreditColumn] = useState<string>("");
  const [dateFormat, setDateFormat] = useState<string>("MM/DD/YYYY");
  const [reverseSign, setReverseSign] = useState<boolean>(false);
  const [saveMapping, setSaveMapping] = useState<boolean>(true);
  
  // Categorization
  const [importedTransactions, setImportedTransactions] = useState<Transaction[]>([]);
  const [showCategorizeDialog, setShowCategorizeDialog] = useState(false);

  async function handleCreateSource() {
    if (!newSourceName) return;
    
    try {
      const newSource = await createSource({
        name: newSourceName,
        type: newSourceType as any,
        parser_name: null,
      });
      setSelectedSourceId(newSource.id);
      setShowNewSourceDialog(false);
      setNewSourceName("");
      setNewSourceType("credit_card");
    } catch (err: any) {
      setError(err.message || "Failed to create source");
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!selectedSourceId) {
      setError("Please select or create a source first");
      return;
    }

    setLoadingPreview(true);
    setError(null);
    setSuccess(null);
    setCsvPreview(null);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target?.result as string;
        setCsvText(text);

        try {
          // Get CSV preview
          const preview = await transactionService.previewCSV(text);
          setCsvPreview(preview);

          // Check if there's a saved mapping for this source
          try {
            const mapping = await transactionService.getMapping(selectedSourceId);
            setSavedMapping(mapping);
            
            // Auto-fill form with saved mapping
            setDateColumn(mapping.date_column);
            setDescriptionColumn(mapping.description_column);
            setAmountFormat(mapping.amount_format);
            setAmountColumn(mapping.amount_column || "");
            setDebitColumn(mapping.debit_column || "");
            setCreditColumn(mapping.credit_column || "");
            setDateFormat(mapping.date_format);
            setReverseSign(mapping.reverse_sign || false);
          } catch (mappingErr) {
            // No saved mapping, try to auto-detect
            autoDetectColumns(preview.headers);
          }
        } catch (err: any) {
          setError(err.message || "Failed to preview CSV");
        } finally {
          setLoadingPreview(false);
        }
      };
      reader.readAsText(file);
    } catch (err: any) {
      setError(err.message || "Failed to read file");
      setLoadingPreview(false);
    }
  }

  function autoDetectColumns(headers: string[]) {
    // Smart defaults: look for common column names
    const lowerHeaders = headers.map(h => h.toLowerCase());

    // Date column
    const dateIdx = lowerHeaders.findIndex(h => h.includes("date"));
    if (dateIdx !== -1) setDateColumn(headers[dateIdx]);

    // Description column
    const descIdx = lowerHeaders.findIndex(h => 
      h.includes("description") || h.includes("merchant") || h.includes("payee")
    );
    if (descIdx !== -1) setDescriptionColumn(headers[descIdx]);

    // Amount format detection
    const hasDebit = lowerHeaders.some(h => h.includes("debit"));
    const hasCredit = lowerHeaders.some(h => h.includes("credit"));
    const hasAmount = lowerHeaders.some(h => h.includes("amount"));

    if (hasDebit && hasCredit) {
      setAmountFormat("split");
      const debitIdx = lowerHeaders.findIndex(h => h.includes("debit"));
      const creditIdx = lowerHeaders.findIndex(h => h.includes("credit"));
      if (debitIdx !== -1) setDebitColumn(headers[debitIdx]);
      if (creditIdx !== -1) setCreditColumn(headers[creditIdx]);
    } else if (hasAmount) {
      setAmountFormat("single");
      const amountIdx = lowerHeaders.findIndex(h => h.includes("amount"));
      if (amountIdx !== -1) setAmountColumn(headers[amountIdx]);
    }
  }

  async function handleImportWithMapping() {
    if (!csvText || !selectedSourceId) return;

    // Validate mapping
    if (!dateColumn || !descriptionColumn) {
      setError("Date and Description columns are required");
      return;
    }

    if (amountFormat === "single" && !amountColumn) {
      setError("Amount column is required for single column format");
      return;
    }

    if (amountFormat === "split" && (!debitColumn || !creditColumn)) {
      setError("Debit and Credit columns are required for split format");
      return;
    }

    setImporting(true);
    setError(null);
    setSuccess(null);

    try {
      // Save mapping if requested
      if (saveMapping) {
        await transactionService.saveMapping(selectedSourceId, {
          name: `${sources.find(s => s.id === selectedSourceId)?.name} Mapping`,
          date_column: dateColumn,
          description_column: descriptionColumn,
          amount_format: amountFormat,
          amount_column: amountFormat === "single" ? amountColumn : undefined,
          debit_column: amountFormat === "split" ? debitColumn : undefined,
          credit_column: amountFormat === "split" ? creditColumn : undefined,
          date_format: dateFormat,
          reverse_sign: reverseSign,
        });
      }

      // Import transactions (this will use the old parser for now)
      const result = await importCSV(csvText, selectedSourceId);
      setSuccess(`Successfully imported ${result.count} transactions!`);
      
      // Reset form
      setCsvText("");
      setCsvPreview(null);
      setSavedMapping(null);
    } catch (err: any) {
      setError(err.message || "Failed to import transactions");
    } finally {
      setImporting(false);
    }
  }

  function handleCancelMapping() {
    setCsvText("");
    setCsvPreview(null);
    setSavedMapping(null);
    setError(null);
  }

  async function handleDeleteAll() {
    setDeleting(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await deleteAllTransactions();
      setSuccess(result.message);
      setShowDeleteAllDialog(false);
    } catch (err: any) {
      setError(err.message || "Failed to delete transactions");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Import Transactions</h2>
        <p className="mt-1 text-muted-foreground">
          Upload CSV files from your bank accounts or credit cards
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-lg font-semibold">Step 1: Select Source</h3>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <select
            value={selectedSourceId}
            onChange={(e) => setSelectedSourceId(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="">Select source</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.name} ({source.type.replace("_", " ")})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowNewSourceDialog(true)}
            className="rounded-md border border-border px-3 py-2 text-sm whitespace-nowrap"
          >
            + New Source
          </button>
        </div>

        <h3 className="mt-5 text-lg font-semibold">Step 2: Upload CSV File</h3>
        <div className="mt-2 text-center">
          <label className="inline-flex cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            {loadingPreview ? "Loading..." : "Upload CSV File"}
            <input
              type="file"
              hidden
              accept=".csv"
              onChange={handleFileUpload}
              disabled={!selectedSourceId || importing || loadingPreview}
            />
          </label>
        </div>

        {loadingPreview && <p className="mt-2 text-center text-sm text-muted-foreground">Reading CSV preview...</p>}
        {error && <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {success && (
          <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <p>{success}</p>
            <a href="/transactions" className="mt-2 inline-block rounded-md border border-emerald-300 px-2 py-1 text-xs">
              View Transactions
            </a>
          </div>
        )}
      </section>

      {csvPreview && (
        <section className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-semibold">CSV Preview ({csvPreview.totalRows} rows)</h3>
            {savedMapping && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                Using Saved Mapping
              </span>
            )}
          </div>

          <div className="mb-4 overflow-x-auto rounded-md border border-border">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  {csvPreview.headers.map((header, idx) => (
                    <th key={idx} className="px-2 py-1">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {csvPreview.previewRows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="border-t border-border">
                    {row.map((cell, cellIdx) => (
                      <td key={cellIdx} className="px-2 py-1">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-semibold">Step 3: Map Columns</h3>
          <div className="mb-3 mt-1 rounded-md border border-blue-200 bg-blue-50 p-2 text-sm text-blue-700">
            Tell us which columns contain what data so we can import correctly.
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SelectField label="Date Column *" value={dateColumn} onChange={setDateColumn} options={csvPreview.headers} />
            <SelectField
              label="Description Column *"
              value={descriptionColumn}
              onChange={setDescriptionColumn}
              options={csvPreview.headers}
            />
            <SelectField
              label="Amount Format *"
              value={amountFormat}
              onChange={(value) => setAmountFormat(value as "single" | "split")}
              options={[
                { value: "single", label: "Single Column (one amount per row)" },
                { value: "split", label: "Separate Debit/Credit Columns" },
              ]}
            />
            <SelectField
              label="Date Format"
              value={dateFormat}
              onChange={setDateFormat}
              options={["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"]}
            />

            {amountFormat === "single" ? (
              <>
                <SelectField
                  label="Amount Column *"
                  value={amountColumn}
                  onChange={setAmountColumn}
                  options={csvPreview.headers}
                />
                <label className="flex items-start gap-2 rounded-md border border-border p-2 text-sm">
                  <input
                    type="checkbox"
                    checked={reverseSign}
                    onChange={(e) => setReverseSign(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="font-medium">Reverse sign (+ becomes -, - becomes +)</span>
                    <br />
                    <span className="text-xs text-muted-foreground">
                      For banks like Amex where charges are positive
                    </span>
                  </span>
                </label>
              </>
            ) : (
              <>
                <SelectField
                  label="Debit Column * (Money Out)"
                  value={debitColumn}
                  onChange={setDebitColumn}
                  options={csvPreview.headers}
                />
                <SelectField
                  label="Credit Column * (Money In)"
                  value={creditColumn}
                  onChange={setCreditColumn}
                  options={csvPreview.headers}
                />
              </>
            )}
          </div>

          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={saveMapping}
              onChange={(e) => setSaveMapping(e.target.checked)}
            />
            Save this mapping for future imports from this source
          </label>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelMapping}
              disabled={importing}
              className="rounded-md border border-border px-3 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImportWithMapping}
              disabled={importing || !dateColumn || !descriptionColumn}
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {importing ? "Importing..." : `Import ${csvPreview.totalRows} Transactions`}
            </button>
          </div>
        </section>
      )}

      <section className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-lg font-semibold">CSV Format Guide</h3>
        <div className="mt-2 rounded-md border border-blue-200 bg-blue-50 p-2 text-sm text-blue-700">
          The importer supports multiple CSV formats and will automatically detect the format.
        </div>
        <p className="mt-2 text-sm">Supported formats:</p>
        <ul className="ml-5 mt-1 list-disc text-sm">
          <li><strong>Generic Bank:</strong> Status, Date, Description, Debit, Credit, Member Name</li>
          <li><strong>Chase:</strong> Transaction Date, Post Date, Description, Category, Type, Amount</li>
          <li><strong>Amex:</strong> Date, Description, Amount, Member</li>
        </ul>
      </section>

      <section className="rounded-lg border border-red-300 bg-red-50 p-4">
        <h3 className="text-lg font-semibold text-red-700">Danger Zone</h3>
        <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-800">
          This action cannot be undone. All transaction data will be permanently deleted.
        </div>
        <button
          type="button"
          onClick={() => setShowDeleteAllDialog(true)}
          disabled={deleting}
          className="mt-3 rounded-md border border-red-300 bg-white px-3 py-2 text-sm text-red-700 disabled:opacity-60"
        >
          🗑 Clear All Transactions
        </button>
      </section>

      {showNewSourceDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">Create New Source</h3>
            <div className="mt-3 space-y-3">
              <input
                autoFocus
                value={newSourceName}
                onChange={(e) => setNewSourceName(e.target.value)}
                placeholder="Source Name (e.g., Chase Sapphire, Wells Fargo Checking)"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <select
                value={newSourceType}
                onChange={(e) => setNewSourceType(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="checking">Checking Account</option>
                <option value="savings">Savings Account</option>
                <option value="credit_card">Credit Card</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewSourceDialog(false)}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateSource}
                disabled={!newSourceName}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteAllDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">Delete All Transactions?</h3>
            <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <strong>Warning:</strong> This will permanently delete ALL transactions from the database.
              This action cannot be undone!
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Are you sure you want to continue? You will need to re-import your CSV files after this.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteAllDialog(false)}
                disabled={deleting}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAll}
                disabled={deleting}
                className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete All"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type SelectOption = string | { value: string; label: string };

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
}) {
  return (
    <label className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
      >
        <option value="">Select...</option>
        {options.map((option) => {
          if (typeof option === "string") {
            return (
              <option key={option} value={option}>
                {option}
              </option>
            );
          }
          return (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}
