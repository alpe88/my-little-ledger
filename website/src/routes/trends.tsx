import { createFileRoute } from "@tanstack/react-router";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  LinearProgress,
  CircularProgress,
  Alert,
} from "@mui/material";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import { useAnalytics } from "../hooks/use-analytics";

export const Route = createFileRoute("/trends")({
  component: TrendsPage,
});

function TrendsPage() {
  const { categorySpending, monthlyTrends, loading, error } = useAnalytics();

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
          Failed to load analytics: {error.message}
        </Alert>
      </Container>
    );
  }

  const currentMonth = monthlyTrends[0];
  const previousMonth = monthlyTrends[1];

  const expenseChange = previousMonth
    ? ((currentMonth.expenses - previousMonth.expenses) / previousMonth.expenses) * 100
    : 0;

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Spending Trends
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Analyze your spending patterns and budget performance
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 3, mb: 4 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              This Month
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Income
              </Typography>
              <Typography variant="h4" color="success.main" fontWeight="bold">
                ${currentMonth.income.toFixed(2)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Expenses
              </Typography>
              <Typography variant="h4" color="error.main" fontWeight="bold">
                ${currentMonth.expenses.toFixed(2)}
              </Typography>
            </Box>
            <Box sx={{ mt: 2, display: "flex", alignItems: "center", gap: 1 }}>
              {expenseChange > 0 ? (
                <TrendingUpIcon color="error" />
              ) : (
                <TrendingDownIcon color="success" />
              )}
              <Typography
                variant="body2"
                color={expenseChange > 0 ? "error" : "success.main"}
              >
                {Math.abs(expenseChange).toFixed(1)}% vs last month
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Savings Rate
            </Typography>
            <Typography variant="h4" color="primary" fontWeight="bold">
              {currentMonth && currentMonth.income > 0
                ? (((currentMonth.income - currentMonth.expenses) / currentMonth.income) * 100).toFixed(1)
                : 0}
              %
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              You saved ${currentMonth ? (currentMonth.income - currentMonth.expenses).toFixed(2) : "0.00"} this month
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Budget vs Actual Spending
          </Typography>
          <Box sx={{ mt: 3 }}>
            {categorySpending.map((item) => {
              const percentage = item.allocated > 0 ? (item.spent / item.allocated) * 100 : 0;
              const isOverBudget = percentage > 100;

              return (
                <Box key={item.category_id} sx={{ mb: 3 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                    <Typography variant="body1" fontWeight="medium">
                      {item.category_name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color={isOverBudget ? "error" : "text.secondary"}
                    >
                      ${item.spent.toFixed(2)} / ${item.allocated.toFixed(2)}
                      {isOverBudget && " (Over budget!)"}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(percentage, 100)}
                    color={isOverBudget ? "error" : percentage > 80 ? "warning" : "success"}
                    sx={{ height: 8, borderRadius: 1 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {percentage.toFixed(0)}% used
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Monthly History
          </Typography>
          <Box sx={{ mt: 2 }}>
            {monthlyTrends.map((month) => (
              <Box
                key={month.month}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  py: 2,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  "&:last-child": { borderBottom: "none" },
                }}
              >
                <Typography variant="body1">{month.month}</Typography>
                <Box sx={{ display: "flex", gap: 4 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Income
                    </Typography>
                    <Typography variant="body1" color="success.main" fontWeight="medium">
                      ${month.income.toFixed(2)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Expenses
                    </Typography>
                    <Typography variant="body1" color="error.main" fontWeight="medium">
                      ${month.expenses.toFixed(2)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Net
                    </Typography>
                    <Typography
                      variant="body1"
                      color={month.income - month.expenses >= 0 ? "success.main" : "error.main"}
                      fontWeight="medium"
                    >
                      ${(month.income - month.expenses).toFixed(2)}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}

