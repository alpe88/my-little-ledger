import { AppBar, Toolbar, Typography, Button, Box } from "@mui/material";
import { Link } from "@tanstack/react-router";
import ColorModeSelect from "../theme/color-mode-select";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";

export default function Navigation() {
  const navItems = [
    { label: "Dashboard", path: "/" },
    { label: "Accounts", path: "/accounts" },
    { label: "Budget", path: "/budget" },
    { label: "Import", path: "/import" },
    { label: "Transactions", path: "/transactions" },
    { label: "Transfers", path: "/transfers" },
    { label: "Trends", path: "/trends" },
    { label: "Rules", path: "/rules" },
  ];

  return (
    <AppBar 
      position="static" 
      sx={{ 
        bgcolor: "#1976d2",
        backgroundImage: "none",
      }}
    >
      <Toolbar>
        <AccountBalanceWalletIcon sx={{ mr: 2, color: "#ffffff" }} />
        <Typography 
          variant="h6" 
          component="div" 
          sx={{ flexGrow: 0, mr: 4, color: "#ffffff", fontWeight: "bold" }}
        >
          My Little Ledger
        </Typography>

        <Box sx={{ flexGrow: 1, display: "flex", gap: 1 }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              component={Link}
              to={item.path}
              sx={{
                color: "#ffffff !important",
                fontWeight: 500,
                fontSize: "0.95rem",
                "&:hover": {
                  bgcolor: "rgba(255, 255, 255, 0.15)",
                },
              }}
              activeProps={{
                style: {
                  fontWeight: "bold",
                  backgroundColor: "rgba(255, 255, 255, 0.25)",
                  textDecoration: "underline",
                },
              }}
            >
              {item.label}
            </Button>
          ))}
        </Box>

        <ColorModeSelect />
      </Toolbar>
    </AppBar>
  );
}

