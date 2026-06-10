import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";

const isGitHubPagesBuild = process.env.GITHUB_PAGES === "true";

// https://vite.dev/config/
export default defineConfig({
  base: isGitHubPagesBuild ? "/my-little-ledger/" : "/",
  plugins: [TanStackRouterVite(), react()],
});
