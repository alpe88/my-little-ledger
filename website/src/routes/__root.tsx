import { createRootRoute, Outlet } from "@tanstack/react-router";
import Navigation from "../components/navigation";

export const Route = createRootRoute({
  component: () => (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navigation />
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  ),
});

