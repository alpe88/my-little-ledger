import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Select,
  MenuItem,
  FormControl,
  Box,
  CircularProgress,
  Alert,
  Button,
  IconButton,
} from "@mui/material";
import CallSplitIcon from "@mui/icons-material/CallSplit";
import { useTransactions } from "../hooks/use-transactions";
import { useCategories } from "../hooks/use-categories";
import { useSources } from "../hooks/use-sources";
import { useSplits } from "../hooks/use-splits";
import { TransactionTags } from "../components/transaction-tags";
import { SplitTransactionDialog } from "../components/split-transaction-dialog";
import type { Transaction } from "../types/budget";
import type { CreateSplitRequest } from "../types/split";

export const Route = createFileRoute("/transactions")({
  component: TransactionsPage,
});

function TransactionsPage() {
  const { transactions, loading: txnLoading, error: txnError, updateTransaction, refetch } = useTransactions();
  const { flatCategories, categories, loading: catLoading } = useCategories(true);
  const { sources } = useSources();
  const { saveSplits } = useSplits();
  
  const [splitDialogOpen, setSplitDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  // Filter to only show uncategorized transactions
  const uncategorizedTransactions = transactions.filter((t) => !t.category_id);

  const handleCategoryChange = async (transactionId: string, categoryId: string) => {
    try {
      await updateTransaction(transactionId, { 
        category_id: categoryId || null 
      });
    } catch (err) {
      console.error("Failed to update category:", err);
    }
  };

  const handleOpenSplitDialog = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setSplitDialogOpen(true);
  };

  const handleCloseSplitDialog = () => {
    setSplitDialogOpen(false);
    setSelectedTransaction(null);
  };

  const handleSaveSplits = async (splits: CreateSplitRequest[]) => {
    if (!selectedTransaction) return;
    
    try {
      await saveSplits(selectedTransaction.id, { splits });
      await refetch(); // Refresh transactions
    } catch (err) {
      console.error("Failed to save splits:", err);
      throw err;
    }
  };

  const totalDebits = uncategorizedTransactions
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const totalCredits = uncategorizedTransactions
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const netFlow = totalDebits - totalCredits;

  if (txnLoading || catLoading) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (txnError) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to load transactions: {txnError.message}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Uncategorized Transactions
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Categorize your imported transactions ({uncategorizedTransactions.length} remaining)
      </Typography>

      <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="subtitle2" color="text.secondary">
              Money In (Debits)
            </Typography>
            <Typography variant="h5" color="success.main" fontWeight="bold">
              +${totalDebits.toFixed(2)}
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="subtitle2" color="text.secondary">
              Money Out (Credits)
            </Typography>
            <Typography variant="h5" color="error.main" fontWeight="bold">
              -${totalCredits.toFixed(2)}
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="subtitle2" color="text.secondary">
              Net Flow
            </Typography>
            <Typography
              variant="h5"
              color={netFlow >= 0 ? "success.main" : "error.main"}
              fontWeight="bold"
            >
              {netFlow >= 0 ? "+" : ""}${netFlow.toFixed(2)}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Tags</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Transfer</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell align="center">Split</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {uncategorizedTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                      <Typography variant="h6" color="text.secondary">
                        🎉 All transactions categorized!
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        No uncategorized transactions to show
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  uncategorizedTransactions.map((transaction) => (
                  <TableRow key={transaction.id} hover>
                    <TableCell>{transaction.date}</TableCell>
                    <TableCell>{transaction.description}</TableCell>
                    <TableCell>
                      <Chip 
                        label={sources.find((s) => s.id === transaction.source)?.name || transaction.source || "Unknown"} 
                        size="small" 
                        variant="outlined" 
                      />
                    </TableCell>
                    <TableCell>
                      <FormControl size="small" fullWidth>
                        <Select
                          value={transaction.category_id || ""}
                          onChange={(e) =>
                            handleCategoryChange(transaction.id, e.target.value)
                          }
                          displayEmpty
                        >
                          <MenuItem value="">
                            <em>Uncategorized</em>
                          </MenuItem>
                          {flatCategories.map((cat) => (
                            <MenuItem 
                              key={cat.id} 
                              value={cat.id}
                              sx={{ pl: (cat.level || 0) * 4 + 2 }}
                            >
                              {cat.level && cat.level > 0 && "→ "}
                              {cat.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell>
                      <TransactionTags transactionId={transaction.id} />
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const source = sources.find((s) => s.id === transaction.source);
                        const isPayment = transaction.type === "debit" && source?.type === "credit_card";
                        const label = transaction.type === "debit"
                          ? (isPayment ? "Payment" : "Income")
                          : "Expense";
                        const color = isPayment ? "info" : (transaction.type === "debit" ? "success" : "error");
                        
                        return (
                          <Chip
                            label={label}
                            color={color}
                            size="small"
                          />
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      {transaction.transfer_linked_transaction_id ? (
                        <Chip
                          label="Linked"
                          color="warning"
                          size="small"
                          variant="outlined"
                          title="This transaction is linked as a transfer (excluded from balance calculations)"
                        />
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          -
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {(() => {
                        const source = sources.find((s) => s.id === transaction.source);
                        const isPayment = transaction.type === "debit" && source?.type === "credit_card";
                        const color = isPayment ? "info.main" : (transaction.type === "debit" ? "success.main" : "error.main");
                        
                        return (
                          <Typography
                            fontWeight="bold"
                            color={color}
                          >
                            {transaction.type === "debit" ? "+" : "-"}$
                            {Math.abs(transaction.amount).toFixed(2)}
                          </Typography>
                        );
                      })()}
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<CallSplitIcon />}
                        onClick={() => handleOpenSplitDialog(transaction)}
                      >
                        Split
                      </Button>
                    </TableCell>
                  </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <SplitTransactionDialog
        open={splitDialogOpen}
        transaction={selectedTransaction}
        categories={categories}
        onClose={handleCloseSplitDialog}
        onSave={handleSaveSplits}
      />
    </Container>
  );
}

