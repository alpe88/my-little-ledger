import { useMemo, type PropsWithChildren } from "react";
import { ThemeProvider as MuiThemeProvider, createTheme } from "@mui/material/styles";
import { themeCustomizations } from "./customizations";
import { colorSchemes, typography, shadows, shape } from "./theme-primitives";

export function AppTheme({ children }: PropsWithChildren) {
  const theme = useMemo(() => {
    return createTheme({
      cssVariables: {
        colorSchemeSelector: "data-mui-color-scheme",
        cssVarPrefix: "ledger",
      },
      colorSchemes,
      typography,
      shadows,
      shape,
      components: themeCustomizations,
    });
  }, []);

  return (
    <MuiThemeProvider theme={theme} disableTransitionOnChange>
      {children}
    </MuiThemeProvider>
  );
}

