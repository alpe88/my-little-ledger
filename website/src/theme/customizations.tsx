import { alpha } from "@mui/material/styles";
import { gray, green, red } from "./theme-primitives";
import type { Components, Theme } from "@mui/material/styles";

// Simplified combined customizations for the budgeting app
export const themeCustomizations: Components<Theme> = {
  // Buttons
  MuiButton: {
    styleOverrides: {
      root: ({ theme }) => ({
        boxShadow: "none",
        borderRadius: theme.shape.borderRadius,
        textTransform: "none",
        fontWeight: 500,
      }),
      contained: () => ({
        "&:hover": {
          boxShadow: "none",
        },
      }),
    },
  },

  // Cards
  MuiCard: {
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: theme.shape.borderRadius,
        border: `1px solid ${theme.palette.divider}`,
        boxShadow: "none",
      }),
    },
  },

  // Tables
  MuiTableCell: {
    styleOverrides: {
      root: ({ theme }) => ({
        borderColor: theme.palette.divider,
      }),
      head: ({ theme }) => ({
        fontWeight: 600,
        backgroundColor: alpha(gray[50], 0.5),
        ...theme.applyStyles("dark", {
          backgroundColor: alpha(gray[800], 0.5),
        }),
      }),
    },
  },

  MuiTableRow: {
    styleOverrides: {
      root: ({ theme }) => ({
        "&:hover": {
          backgroundColor: alpha(gray[100], 0.5),
        },
        ...theme.applyStyles("dark", {
          "&:hover": {
            backgroundColor: alpha(gray[800], 0.5),
          },
        }),
      }),
    },
  },

  // Chips (for categories)
  MuiChip: {
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: theme.shape.borderRadius,
        fontWeight: 500,
      }),
      colorSuccess: {
        backgroundColor: alpha(green[400], 0.2),
        color: green[700],
        border: `1px solid ${alpha(green[400], 0.3)}`,
      },
      colorError: {
        backgroundColor: alpha(red[400], 0.2),
        color: red[700],
        border: `1px solid ${alpha(red[400], 0.3)}`,
      },
    },
  },

  // AppBar
  MuiAppBar: {
    styleOverrides: {
      root: ({ theme }) => ({
        boxShadow: "none",
        border: `1px solid ${theme.palette.divider}`,
        backgroundColor: theme.palette.background.paper,
      }),
    },
  },

  // Paper
  MuiPaper: {
    styleOverrides: {
      root: () => ({
        backgroundImage: "none",
      }),
    },
  },

  // Inputs
  MuiTextField: {
    styleOverrides: {
      root: {
        "& .MuiOutlinedInput-root": {
          borderRadius: 8,
        },
      },
    },
  },
};

