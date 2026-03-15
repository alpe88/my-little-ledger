import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

type ThemeMode = "light" | "dark" | "system";

interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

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

export function useLedgerTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useLedgerTheme must be used within AppTheme");
  }
  return context;
}

