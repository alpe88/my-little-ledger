import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import { sourceService } from "../services/sources";
import { useSources } from "../hooks/use-sources";
import type { SourceBalance, NetWorth } from "../types/source";

export const Route = createFileRoute("/accounts")({
  component: AccountsPage,
});

function AccountsPage() {
  const { updateSource } = useSources();
  const [balances, setBalances] = useState<SourceBalance[]>([]);
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SourceBalance | null>(null);
  const [startingBalance, setStartingBalance] = useState("");
  const [startingBalanceDate, setStartingBalanceDate] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [balancesData, netWorthData] = await Promise.all([
        sourceService.getBalances(),
        sourceService.getNetWorth(),
      ]);
      setBalances(balancesData);
      setNetWorth(netWorthData);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load account data");
    } finally {
      setLoading(false);
    }
  }

  function handleOpenEdit(account: SourceBalance) {
    setEditingAccount(account);
    setStartingBalance(account.starting_balance?.toString() || "0");
    setStartingBalanceDate(account.starting_balance_date || "");
    setEditDialogOpen(true);
  }

  async function handleSaveBalance() {
    if (!editingAccount) return;

    try {
      await updateSource(editingAccount.id, {
        starting_balance: parseFloat(startingBalance) || 0,
        starting_balance_date: startingBalanceDate || null,
      });
      setEditDialogOpen(false);
      loadData(); // Refresh data
    } catch (err: any) {
      setError(err.message || "Failed to update balance");
    }
  }

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Accounts & Balances
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Track your account balances and net worth
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Net Worth Summary */}
      {netWorth && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
            gap: 2,
            mb: 4,
          }}
        >
          <Card variant="outlined">
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Total Assets
              </Typography>
              <Typography variant="h5" color="success.main" fontWeight="bold">
                ${netWorth.total_assets.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>

          <Card variant="outlined">
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Total Liabilities
              </Typography>
              <Typography variant="h5" color="error.main" fontWeight="bold">
                ${netWorth.total_liabilities.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>

          <Card variant="outlined" sx={{ bgcolor: "primary.50" }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Net Worth
              </Typography>
              <Typography variant="h5" color="primary.main" fontWeight="bold">
                ${netWorth.net_worth.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Accounts Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Account Balances
          </Typography>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Account</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Starting Balance</TableCell>
                  <TableCell align="right">Transaction Changes</TableCell>
                  <TableCell align="right">Current Balance</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {balances.map((account) => (
                  <TableRow key={account.id} hover>
                    <TableCell>
                      <Typography fontWeight="medium">{account.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {account.type.replace("_", " ")}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={account.account_type === "asset" ? "Asset" : "Liability"}
                        color={account.account_type === "asset" ? "success" : "error"}
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="right">
                      ${(account.starting_balance || 0).toFixed(2)}
                      {account.starting_balance_date && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          as of {account.starting_balance_date}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        color={account.transaction_total >= 0 ? "success.main" : "error.main"}
                      >
                        {account.transaction_total >= 0 ? "+" : ""}$
                        {account.transaction_total.toFixed(2)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography fontWeight="bold" fontSize="1.1rem">
                        ${account.current_balance.toFixed(2)}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenEdit(account)}
                        title="Edit starting balance"
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Edit Balance Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Starting Balance</DialogTitle>
        <DialogContent>
          {editingAccount && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                {editingAccount.name}
              </Typography>

              <TextField
                label="Starting Balance"
                type="number"
                fullWidth
                value={startingBalance}
                onChange={(e) => setStartingBalance(e.target.value)}
                sx={{ mb: 2 }}
                helperText="Your account balance before importing transactions"
              />

              <TextField
                label="Starting Balance Date"
                type="date"
                fullWidth
                value={startingBalanceDate}
                onChange={(e) => setStartingBalanceDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                helperText="Transactions before this date won't affect the balance"
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveBalance} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}



