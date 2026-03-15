import { Link } from "@tanstack/react-router";
import ColorModeSelect from "../theme/color-mode-select";

export default function Navigation() {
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
    <header className="border-b border-border bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-4 py-3 md:px-6">
        <span className="text-xl">💼</span>
        <h1 className="mr-4 text-lg font-bold">My Little Ledger</h1>

        <nav className="flex flex-1 flex-wrap gap-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-primary-foreground/90 transition hover:bg-white/15 hover:text-primary-foreground"
              activeProps={{
                className:
                  "rounded-md bg-white/25 px-3 py-1.5 text-sm font-semibold text-primary-foreground underline",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <ColorModeSelect />
      </div>
    </header>
  );
}

