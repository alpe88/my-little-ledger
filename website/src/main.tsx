import ReactDOM from "react-dom/client";
import { StrictMode } from "react";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { AppTheme } from "./theme/theme-provider";
import { AuthProvider } from "./components/auth-provider";
import { routeTree } from "./routeTree.gen";
import "./index.css";

// Create a new router instance
const router = createRouter({ routeTree });

// Register router for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Render the app
const rootElement = document.getElementById("root")!;

if (!rootElement.innerHTML) {
  ReactDOM.createRoot(rootElement).render(
    <StrictMode>
      <AppTheme>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </AppTheme>
    </StrictMode>
  );
}
