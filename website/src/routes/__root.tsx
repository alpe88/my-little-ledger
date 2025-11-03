import { createRootRoute, Outlet } from "@tanstack/react-router";
import { Box } from "@mui/material";
import Navigation from "../components/navigation";

export const Route = createRootRoute({
  component: () => (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Navigation />
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Outlet />
      </Box>
    </Box>
  ),
});

