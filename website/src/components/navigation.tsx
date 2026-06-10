import { Link } from "@tanstack/react-router";
import { useAuth } from "../hooks/use-auth";
import ColorModeSelect from "../theme/color-mode-select";

export default function Navigation() {
  const { user, signOut } = useAuth();
  const navItems = [
    { label: "Dashboard", path: "/" },
    { label: "Accounts", path: "/accounts" },
    { label: "Budget", path: "/budget" },
    { label: "Import", path: "/import" },
    { label: "Transactions", path: "/transactions" },
    { label: "Transfers", path: "/transfers" },
    { label: "Trends", path: "/trends" },
    { label: "Rules", path: "/rules" },
  ];

  return (
    <header className="border-b border-cyan-300/10 bg-slate-950/90 text-slate-100 shadow-lg shadow-cyan-950/10 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-4 py-3 md:px-6">
        <span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan-300/40 bg-cyan-300/15 text-sm text-cyan-200">
          ▣
        </span>
        <h1 className="mr-4 font-mono text-sm font-bold uppercase tracking-wider">my-little-ledger</h1>

        <nav className="flex flex-1 flex-wrap gap-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-cyan-300/10 hover:text-cyan-200"
              activeProps={{
                className:
                  "rounded-md bg-cyan-300/15 px-3 py-1.5 text-sm font-semibold text-cyan-200 underline",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden text-right text-xs text-slate-400 lg:block">
          <p className="font-mono uppercase tracking-wider">{user?.display_name || "Local User"}</p>
          <p>{user?.email}</p>
        </div>
        <ColorModeSelect />
        <button
          type="button"
          onClick={() => void signOut()}
          className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-300/50 hover:text-cyan-200"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}

