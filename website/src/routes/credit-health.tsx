import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  LinearProgress,
} from "@mui/material";
import WarningIcon from "@mui/icons-material/Warning";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import { useCreditHealth } from "../hooks/use-credit-health";

export const Route = createFileRoute("/credit-health")({
  component: CreditHealthPage,
});

function CreditHealthPage() {
  // Default to current month
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [startDate] = useState(firstDay.toISOString().split("T")[0]);
  const [endDate] = useState(lastDay.toISOString().split("T")[0]);

  const { health, summary, loading, error } = useCreditHealth(startDate, endDate);

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  const getHealthStatus = (paidInFull: boolean, netChange: number) => {
    if (paidInFull) {
      return { color: "success", icon: <CheckCircleIcon />, label: "Paid in Full" };
    }
    if (netChange > 0) {
      return {
        color: "error",
        icon: <TrendingUpIcon />,
        label: "Accumulating Debt",
      };
    }
    return { color: "warning", icon: <WarningIcon />, label: "Partial Payment" };
  };

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Credit Card Health
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Track payments vs charges for the current month
      </Typography>

      {/* Overall Summary */}
      {summary && (
        <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary">
                Total Charges
              </Typography>
              <Typography variant="h5" color="error.main" fontWeight="bold">
                ${summary.total_charges.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary">
                Total Payments
              </Typography>
              <Typography variant="h5" color="success.main" fontWeight="bold">
                ${summary.total_payments.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary">
                Net Debt Change
              </Typography>
              <Typography
                variant="h5"
                color={summary.net_debt > 0 ? "error.main" : "success.main"}
                fontWeight="bold"
              >
                {summary.net_debt > 0 ? "+" : ""}${summary.net_debt.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary">
                Interest & Fees
              </Typography>
              <Typography variant="h5" color="error.main" fontWeight="bold">
                ${summary.total_interest.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Overall Status Alert */}
      {summary && summary.carrying_balance && (
        <Alert severity="warning" sx={{ mb: 3 }} icon={<WarningIcon />}>
          <Typography variant="body1" fontWeight="bold">
            ⚠️ You're carrying a balance this month
          </Typography>
          <Typography variant="body2">
            You've paid ${summary.total_payments.toFixed(2)} of $
            {summary.total_charges.toFixed(2)} charged (
            {summary.payment_rate}%). Outstanding: $
            {summary.net_debt.toFixed(2)}
          </Typography>
          {summary.total_interest > 0 && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Cost of carrying balance: ${summary.total_interest.toFixed(2)} in
              interest this month
            </Typography>
          )}
        </Alert>
      )}

      {summary && !summary.carrying_balance && summary.total_charges > 0 && (
        <Alert severity="success" sx={{ mb: 3 }} icon={<CheckCircleIcon />}>
          <Typography variant="body1" fontWeight="bold">
            🎉 All cards paid in full this month!
          </Typography>
          <Typography variant="body2">
            Great job! You paid off ${summary.total_charges.toFixed(2)} in charges.
          </Typography>
        </Alert>
      )}

      {/* Per-Card Breakdown */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Per-Card Breakdown
          </Typography>

          {health.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Typography variant="body1" color="text.secondary">
                No card activity for this month
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Card</TableCell>
                    <TableCell align="right">Charges</TableCell>
                    <TableCell align="right">Payments</TableCell>
                    <TableCell align="right">Interest</TableCell>
                    <TableCell align="right">Net Change</TableCell>
                    <TableCell>Payment Rate</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {health.map((card) => {
                    const status = getHealthStatus(card.paid_in_full, card.net_change);
                    return (
                      <TableRow key={card.source} hover>
                        <TableCell>
                          <Typography fontWeight="medium">
                            {card.source_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {card.charge_count} charges, {card.payment_count} payments
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography color="error.main" fontWeight="medium">
                            ${card.total_charges.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography color="success.main" fontWeight="medium">
                            ${card.total_payments.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {card.total_interest > 0 ? (
                            <Typography color="error.main">
                              ${card.total_interest.toFixed(2)}
                            </Typography>
                          ) : (
                            <Typography color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            fontWeight="bold"
                            color={card.net_change > 0 ? "error.main" : "success.main"}
                          >
                            {card.net_change > 0 ? "+" : ""}$
                            {card.net_change.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ width: "100%", minWidth: 100 }}>
                            <Box
                              sx={{
                                display: "flex",
                                justifyContent: "space-between",
                                mb: 0.5,
                              }}
                            >
                              <Typography variant="caption">
                                {card.payment_rate}%
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={Math.min(parseFloat(card.payment_rate), 100)}
                              color={
                                parseFloat(card.payment_rate) >= 100
                                  ? "success"
                                  : parseFloat(card.payment_rate) >= 50
                                  ? "warning"
                                  : "error"
                              }
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            icon={status.icon}
                            label={status.label}
                            color={status.color as any}
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Tips Box */}
      <Card sx={{ mt: 3, bgcolor: "info.light" }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            💡 Tips
          </Typography>
          <ul style={{ marginLeft: 16 }}>
            <li>
              <Typography variant="body2">
                Pay in full each month to avoid interest charges
              </Typography>
            </li>
            <li>
              <Typography variant="body2">
                Set up auto-pay for at least the minimum payment
              </Typography>
            </li>
            <li>
              <Typography variant="body2">
                Track "Interest & Fees" - that's money you're losing to debt
              </Typography>
            </li>
            <li>
              <Typography variant="body2">
                Use transaction rules to auto-categorize payments: "PAYMENT THANK YOU"
                → Credit Card Payment
              </Typography>
            </li>
          </ul>
        </CardContent>
      </Card>
    </Container>
  );
}



