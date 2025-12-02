import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Container,
  Typography,
  Card,
  CardContent,
  CardActionArea,
  Box,
  CircularProgress,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CategoryIcon from "@mui/icons-material/Category";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { useAnalytics } from "../hooks/use-analytics";
import { useTransactions } from "../hooks/use-transactions";
import { useState, useEffect } from "react";
import { sourceService } from "../services/sources";
import type { NetWorth } from "../types/source";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const { cashFlow, categorySpending, loading: analyticsLoading } = useAnalytics();
  const { transactions, loading: txnLoading } = useTransactions();
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);

  useEffect(() => {
    sourceService.getNetWorth()
      .then(setNetWorth)
      .catch(console.error);
  }, []);

  const loading = analyticsLoading || txnLoading;

  const totalAllocated = categorySpending.reduce((sum, cat) => sum + cat.allocated, 0);
  const totalSpent = categorySpending.reduce((sum, cat) => sum + cat.spent, 0);

  const features = [
    {
      title: "Budget Allocation",
      description: loading
        ? "Loading..."
        : `${categorySpending.length} categories · $${totalAllocated.toFixed(2)} allocated`,
      icon: <AccountBalanceWalletIcon sx={{ fontSize: 48 }} />,
      path: "/budget",
      color: "#1976d2",
    },
    {
      title: "Import Transactions",
      description: "Upload CSV files from your bank accounts",
      icon: <UploadFileIcon sx={{ fontSize: 48 }} />,
      path: "/import",
      color: "#388e3c",
    },
    {
      title: "View Transactions",
      description: loading
        ? "Loading..."
        : `${transactions.length} transactions · Review & categorize`,
      icon: <CategoryIcon sx={{ fontSize: 48 }} />,
      path: "/transactions",
      color: "#f57c00",
    },
    {
      title: "Spending Trends",
      description: loading
        ? "Loading..."
        : `$${totalSpent.toFixed(2)} spent of $${totalAllocated.toFixed(2)}`,
      icon: <TrendingUpIcon sx={{ fontSize: 48 }} />,
      path: "/trends",
      color: "#7b1fa2",
    },
  ];

  return (
    <Container maxWidth="lg">
      <Typography variant="h3" component="h1" gutterBottom sx={{ mb: 2 }}>
        My Little Ledger
      </Typography>
      <Typography variant="h6" color="text.secondary" paragraph>
        Your personal budgeting assistant
      </Typography>

      {/* Quick Stats */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(5, 1fr)" },
              gap: 2,
              mt: 3,
              mb: 4,
            }}
          >
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Net Worth
                </Typography>
                <Typography variant="h5" color="primary.main" fontWeight="bold">
                  ${netWorth?.net_worth.toFixed(2) || "0.00"}
                </Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Total Income (Month)
                </Typography>
                <Typography variant="h5" color="success.main" fontWeight="bold">
                  ${cashFlow?.total_debits.toFixed(2) || "0.00"}
                </Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Total Expenses (Month)
                </Typography>
                <Typography variant="h5" color="error.main" fontWeight="bold">
                  ${cashFlow?.total_credits.toFixed(2) || "0.00"}
                </Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Net Flow
                </Typography>
                <Typography
                  variant="h5"
                  color={
                    (cashFlow?.total_debits || 0) - (cashFlow?.total_credits || 0) >= 0
                      ? "success.main"
                      : "error.main"
                  }
                  fontWeight="bold"
                >
                  ${(
                    (cashFlow?.total_debits || 0) - (cashFlow?.total_credits || 0)
                  ).toFixed(2)}
                </Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Transactions
                </Typography>
                <Typography variant="h5" fontWeight="bold">
                  {transactions.length}
                </Typography>
              </CardContent>
            </Card>
          </Box>

          {/* Main Action Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
              gap: 3,
              mt: 4,
            }}
          >
            {features.map((feature) => (
              <Card key={feature.title} sx={{ height: "100%" }}>
                <CardActionArea
                  onClick={() => navigate({ to: feature.path })}
                  sx={{ height: "100%", p: 2 }}
                >
                  <CardContent sx={{ textAlign: "center" }}>
                    <Box sx={{ color: feature.color, mb: 2 }}>
                      {feature.icon}
                    </Box>
                    <Typography variant="h6" component="h2" gutterBottom>
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {feature.description}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        </>
      )}
    </Container>
  );
}
