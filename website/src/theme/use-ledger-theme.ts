import { useContext } from "react";
import { ThemeContext } from "./theme-context";

export function useLedgerTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useLedgerTheme must be used within AppTheme");
  }
  return context;
}
