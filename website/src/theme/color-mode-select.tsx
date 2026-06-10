import { useLedgerTheme } from "./use-ledger-theme";

export default function ColorModeSelect() {
  const { mode, setMode } = useLedgerTheme();

  const handleToggle = () => {
    if (mode === "light") {
      setMode("dark");
    } else if (mode === "dark") {
      setMode("system");
    } else {
      setMode("light");
    }
  };

  const getIcon = () => {
    switch (mode) {
      case "light":
        return "☀";
      case "dark":
        return "🌙";
      default:
        return "🖥";
    }
  };

  const getLabel = () => {
    switch (mode) {
      case "light":
        return "Light mode";
      case "dark":
        return "Dark mode";
      default:
        return "System mode";
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={getLabel()}
      className="rounded-md border border-white/30 bg-white/10 px-3 py-1 text-sm text-white transition hover:bg-white/20"
    >
      {getIcon()}
    </button>
  );
}

