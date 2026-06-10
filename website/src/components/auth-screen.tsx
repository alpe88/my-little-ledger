import { useState } from "react";
import { useAuth } from "../hooks/use-auth";

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp({ email, password, display_name: displayName });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen overflow-hidden bg-[#06111e] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,rgba(20,241,203,0.18),transparent_28%),radial-gradient(circle_at_78%_8%,rgba(37,99,235,0.18),transparent_30%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,.8)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.8)_1px,transparent_1px)] [background-size:48px_48px]" />

      <section className="relative grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col justify-between border-r border-cyan-300/10 p-8 md:p-12">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-lg border border-cyan-300/40 bg-cyan-300/15 text-cyan-200 shadow-[0_0_24px_rgba(20,241,203,.35)]">
              ▣
            </div>
            <p className="font-mono text-sm font-semibold uppercase tracking-wider text-slate-100">
              my-little-ledger
            </p>
          </div>

          <div className="max-w-xl py-16">
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/70">
              Local-first finance
            </p>
            <h1 className="max-w-lg text-5xl font-black leading-none tracking-tight md:text-7xl">
              Every dollar. <span className="text-cyan-300">Accounted for.</span>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-6 text-slate-400">
              A personal budgeting OS that runs entirely in your browser. Import
              statements, categorize spend, and track budgets without a server.
            </p>
            <div className="mt-10 flex flex-wrap gap-3 font-mono text-[11px] uppercase tracking-[0.25em] text-slate-400">
              <span>Encrypted</span>
              <span className="text-cyan-300">+</span>
              <span>IndexedDB</span>
              <span className="text-cyan-300">+</span>
              <span>Extensible API Layer</span>
            </div>
          </div>

          <p className="font-mono text-xs text-slate-500">v1.0 / api-layer: indexeddb</p>
        </div>

        <div className="flex items-center justify-center p-8 md:p-12">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-sm rounded-2xl border border-slate-700/70 bg-slate-950/45 p-6 shadow-2xl shadow-cyan-950/30 backdrop-blur"
          >
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-cyan-300">
              // Authenticate
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight">
              {mode === "signin" ? "Welcome back." : "Create account."}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {mode === "signin" ? "Sign in to continue tracking." : "Your ledger stays in this browser."}
            </p>

            {mode === "signup" && (
              <label className="mt-6 block text-xs font-medium text-slate-300">
                Name
                <input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300/30 transition focus:border-cyan-300 focus:ring-4"
                  placeholder="Jane Ledger"
                />
              </label>
            )}

            <label className="mt-5 block text-xs font-medium text-slate-300">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300/30 transition focus:border-cyan-300 focus:ring-4"
                required
              />
            </label>

            <label className="mt-4 block text-xs font-medium text-slate-300">
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300/30 transition focus:border-cyan-300 focus:ring-4"
                required
              />
            </label>

            {error && (
              <div className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-5 w-full rounded-md bg-cyan-300 px-4 py-2 text-sm font-bold text-slate-950 shadow-[0_0_26px_rgba(20,241,203,.35)] transition hover:bg-cyan-200 disabled:opacity-60"
            >
              {isSubmitting ? "Working..." : mode === "signin" ? "Sign in" : "Create account"}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode((currentMode) => (currentMode === "signin" ? "signup" : "signin"));
                setError(null);
              }}
              className="mt-5 w-full text-center text-xs text-slate-400 transition hover:text-cyan-300"
            >
              {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
