import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Alert,
  CircularProgress,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
} from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AddIcon from "@mui/icons-material/Add";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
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
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Import Transactions
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Upload CSV files from your bank accounts or credit cards
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Step 1: Select Source
          </Typography>
          
          <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start", mb: 3 }}>
            <FormControl fullWidth>
              <InputLabel>Source (Bank/Card)</InputLabel>
              <Select
                value={selectedSourceId}
                onChange={(e) => setSelectedSourceId(e.target.value)}
                label="Source (Bank/Card)"
              >
                {sources.map((source) => (
                  <MenuItem key={source.id} value={source.id}>
                    {source.name} ({source.type.replace("_", " ")})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setShowNewSourceDialog(true)}
              sx={{ minWidth: 150, height: 56 }}
            >
              New Source
            </Button>
          </Box>

          <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
            Step 2: Upload CSV File
          </Typography>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Button
              variant="contained"
              component="label"
              startIcon={<UploadFileIcon />}
              size="large"
              disabled={!selectedSourceId || importing || loadingPreview}
            >
              {loadingPreview ? "Loading..." : "Upload CSV File"}
              <input
                type="file"
                hidden
                accept=".csv"
                onChange={handleFileUpload}
              />
            </Button>
          </Box>

          {loadingPreview && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
              <CircularProgress />
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mt: 2 }} icon={<CheckCircleIcon />}>
              {success}
              <Box sx={{ mt: 2, display: "flex", gap: 2 }}>
                <Button variant="outlined" size="small" href="/transactions">
                  View Transactions
                </Button>
              </Box>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* CSV Preview & Column Mapping */}
      {csvPreview && (
        <>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="h6">
                  CSV Preview ({csvPreview.totalRows} rows)
                </Typography>
                {savedMapping && (
                  <Chip 
                    label="Using Saved Mapping" 
                    color="success" 
                    size="small"
                  />
                )}
              </Box>

              <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {csvPreview.headers.map((header, idx) => (
                        <TableCell key={idx} sx={{ fontWeight: "bold", bgcolor: "action.hover" }}>
                          {header}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {csvPreview.previewRows.map((row, rowIdx) => (
                      <TableRow key={rowIdx} hover>
                        {row.map((cell, cellIdx) => (
                          <TableCell key={cellIdx}>{cell}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Typography variant="h6" gutterBottom>
                Step 3: Map Columns
              </Typography>
              <Alert severity="info" sx={{ mb: 3 }}>
                Tell us which columns contain what data so we can import correctly.
              </Alert>

              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2, mb: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Date Column *</InputLabel>
                  <Select
                    value={dateColumn}
                    onChange={(e) => setDateColumn(e.target.value)}
                    label="Date Column *"
                  >
                    {csvPreview.headers.map((header) => (
                      <MenuItem key={header} value={header}>
                        {header}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Description Column *</InputLabel>
                  <Select
                    value={descriptionColumn}
                    onChange={(e) => setDescriptionColumn(e.target.value)}
                    label="Description Column *"
                  >
                    {csvPreview.headers.map((header) => (
                      <MenuItem key={header} value={header}>
                        {header}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Amount Format *</InputLabel>
                  <Select
                    value={amountFormat}
                    onChange={(e) => setAmountFormat(e.target.value as "single" | "split")}
                    label="Amount Format *"
                  >
                    <MenuItem value="single">Single Column (one amount per row)</MenuItem>
                    <MenuItem value="split">Separate Debit/Credit Columns</MenuItem>
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Date Format</InputLabel>
                  <Select
                    value={dateFormat}
                    onChange={(e) => setDateFormat(e.target.value)}
                    label="Date Format"
                  >
                    <MenuItem value="MM/DD/YYYY">MM/DD/YYYY</MenuItem>
                    <MenuItem value="DD/MM/YYYY">DD/MM/YYYY</MenuItem>
                    <MenuItem value="YYYY-MM-DD">YYYY-MM-DD</MenuItem>
                  </Select>
                </FormControl>

                {amountFormat === "single" ? (
                  <>
                    <FormControl fullWidth>
                      <InputLabel>Amount Column *</InputLabel>
                      <Select
                        value={amountColumn}
                        onChange={(e) => setAmountColumn(e.target.value)}
                        label="Amount Column *"
                      >
                        {csvPreview.headers.map((header) => (
                          <MenuItem key={header} value={header}>
                            {header}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <input
                        type="checkbox"
                        id="reverse-sign"
                        checked={reverseSign}
                        onChange={(e) => setReverseSign(e.target.checked)}
                        style={{ marginRight: 8 }}
                      />
                      <label htmlFor="reverse-sign">
                        <Typography variant="body2">
                          Reverse sign (+ becomes -, - becomes +)
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          For banks like Amex where charges are positive
                        </Typography>
                      </label>
                    </Box>
                  </>
                ) : (
                  <>
                    <FormControl fullWidth>
                      <InputLabel>Debit Column * (Money Out)</InputLabel>
                      <Select
                        value={debitColumn}
                        onChange={(e) => setDebitColumn(e.target.value)}
                        label="Debit Column * (Money Out)"
                      >
                        {csvPreview.headers.map((header) => (
                          <MenuItem key={header} value={header}>
                            {header}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth>
                      <InputLabel>Credit Column * (Money In)</InputLabel>
                      <Select
                        value={creditColumn}
                        onChange={(e) => setCreditColumn(e.target.value)}
                        label="Credit Column * (Money In)"
                      >
                        {csvPreview.headers.map((header) => (
                          <MenuItem key={header} value={header}>
                            {header}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </>
                )}
              </Box>

              <Box sx={{ mb: 3 }}>
                <FormControl>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <input
                      type="checkbox"
                      id="save-mapping"
                      checked={saveMapping}
                      onChange={(e) => setSaveMapping(e.target.checked)}
                      style={{ marginRight: 8 }}
                    />
                    <label htmlFor="save-mapping">
                      <Typography variant="body2">
                        Save this mapping for future imports from this source
                      </Typography>
                    </label>
                  </Box>
                </FormControl>
              </Box>

              <Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
                <Button 
                  variant="outlined" 
                  onClick={handleCancelMapping}
                  disabled={importing}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  onClick={handleImportWithMapping}
                  disabled={importing || !dateColumn || !descriptionColumn}
                  startIcon={importing ? <CircularProgress size={20} /> : <CheckCircleIcon />}
                >
                  {importing ? "Importing..." : `Import ${csvPreview.totalRows} Transactions`}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            CSV Format Guide
          </Typography>
          <Alert severity="info" sx={{ mb: 2 }}>
            The importer supports multiple CSV formats and will automatically detect the format.
          </Alert>
          <Typography variant="body2" paragraph>
            Supported formats:
          </Typography>
          <ul>
            <li>
              <strong>Generic Bank:</strong> Status, Date, Description, Debit, Credit, Member Name
            </li>
            <li>
              <strong>Chase:</strong> Transaction Date, Post Date, Description, Category, Type, Amount
            </li>
            <li>
              <strong>Amex:</strong> Date, Description, Amount, Member
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card sx={{ mt: 3, borderColor: "error.main", borderWidth: 1 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom color="error">
            Danger Zone
          </Typography>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This action cannot be undone. All transaction data will be permanently deleted.
          </Alert>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteForeverIcon />}
            onClick={() => setShowDeleteAllDialog(true)}
            disabled={deleting}
          >
            Clear All Transactions
          </Button>
        </CardContent>
      </Card>

      {/* New Source Dialog */}
      <Dialog open={showNewSourceDialog} onClose={() => setShowNewSourceDialog(false)}>
        <DialogTitle>Create New Source</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Source Name"
            fullWidth
            value={newSourceName}
            onChange={(e) => setNewSourceName(e.target.value)}
            placeholder="e.g., Chase Sapphire, Wells Fargo Checking"
            sx={{ mb: 2, mt: 1 }}
          />
          <FormControl fullWidth>
            <InputLabel>Type</InputLabel>
            <Select
              value={newSourceType}
              onChange={(e) => setNewSourceType(e.target.value)}
              label="Type"
            >
              <MenuItem value="checking">Checking Account</MenuItem>
              <MenuItem value="savings">Savings Account</MenuItem>
              <MenuItem value="credit_card">Credit Card</MenuItem>
              <MenuItem value="other">Other</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowNewSourceDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateSource} variant="contained" disabled={!newSourceName}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete All Confirmation Dialog */}
      <Dialog
        open={showDeleteAllDialog}
        onClose={() => !deleting && setShowDeleteAllDialog(false)}
      >
        <DialogTitle>Delete All Transactions?</DialogTitle>
        <DialogContent>
          <Alert severity="error" sx={{ mb: 2 }}>
            <strong>Warning:</strong> This will permanently delete ALL transactions from the database.
            This action cannot be undone!
          </Alert>
          <Typography variant="body2">
            Are you sure you want to continue? You will need to re-import your CSV files after this.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteAllDialog(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            onClick={handleDeleteAll}
            variant="contained"
            color="error"
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={20} /> : <DeleteForeverIcon />}
          >
            {deleting ? "Deleting..." : "Delete All"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
