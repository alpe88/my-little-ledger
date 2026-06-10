import { useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { ThemeContext, type ThemeMode } from "./theme-context";

export function AppTheme({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const storedMode = localStorage.getItem("ledger-theme-mode");
    if (storedMode === "light" || storedMode === "dark" || storedMode === "system") {
      setMode(storedMode);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const resolvedMode = mode === "system" ? (prefersDark ? "dark" : "light") : mode;

    root.classList.toggle("dark", resolvedMode === "dark");
    localStorage.setItem("ledger-theme-mode", mode);
  }, [mode]);

  const value = useMemo(() => ({ mode, setMode }), [mode]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

