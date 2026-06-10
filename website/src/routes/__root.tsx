import { createRootRoute, Outlet } from "@tanstack/react-router";
import { AuthScreen } from "../components/auth-screen";
import Navigation from "../components/navigation";
import { useAuth } from "../hooks/use-auth";

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#06111e] font-mono text-sm uppercase tracking-[0.35em] text-cyan-300">
        Loading ledger...
      </div>
    );
  }

  if (!user) return <AuthScreen />;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navigation />
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}

