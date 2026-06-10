import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { getErrorMessage } from "../lib/errors";
import { useRules } from "../hooks/use-rules";
import { useCategories } from "../hooks/use-categories";
import { useSources } from "../hooks/use-sources";

export const Route = createFileRoute("/rules")({
  component: RulesPage,
});

function RulesPage() {
  const { rules, loading, createRule, deleteRule, applyRules } = useRules();
  const { flatCategories } = useCategories();
  const { sources } = useSources();

  const [showDialog, setShowDialog] = useState(false);
  const [newRule, setNewRule] = useState({
    pattern: "",
    match_type: "contains" as "contains" | "starts_with" | "exact",
    category_id: "",
    source_id: "",
    priority: 0,
  });

  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateRule() {
    try {
      setError(null);
      await createRule({
        pattern: newRule.pattern,
        match_type: newRule.match_type,
        category_id: newRule.category_id,
        source_id: newRule.source_id || null,
        priority: newRule.priority,
      });
      setShowDialog(false);
      setNewRule({
        pattern: "",
        match_type: "contains",
        category_id: "",
        source_id: "",
        priority: 0,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create rule"));
    }
  }

  async function handleApplyRules() {
    try {
      setApplying(true);
      setApplyResult(null);
      setError(null);
      const result = await applyRules();
      setApplyResult(
        `Categorized ${result.categorized} of ${result.total} uncategorized transactions`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to apply rules"));
    } finally {
      setApplying(false);
    }
  }

  async function handleDeleteRule(id: string) {
    if (confirm("Are you sure you want to delete this rule?")) {
      try {
        await deleteRule(id);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to delete rule"));
      }
    }
  }

  const getMatchTypeLabel = (type: string) => {
    switch (type) {
      case "contains":
        return "Contains";
      case "starts_with":
        return "Starts With";
      case "exact":
        return "Exact Match";
      default:
        return type;
    }
  };

  if (loading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading rules...</div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Transaction Rules</h2>
        <p className="mt-1 text-muted-foreground">
          Automatically categorize transactions based on description patterns
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setShowDialog(true)}
          className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
        >
          + New Rule
        </button>
        <button
          type="button"
          onClick={handleApplyRules}
          disabled={applying || rules.length === 0}
          className="rounded-md border border-border px-3 py-2 text-sm disabled:opacity-60"
        >
          {applying ? "Applying..." : "▶ Apply Rules to Uncategorized"}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {applyResult && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {applyResult}
        </div>
      )}

      <section className="rounded-lg border border-border bg-card p-4">
          {rules.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-lg font-semibold text-muted-foreground">No rules yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create your first rule to automatically categorize transactions
              </p>
              <button
                type="button"
                onClick={() => setShowDialog(true)}
                className="mt-3 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
              >
                Create Rule
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Pattern</th>
                    <th className="px-3 py-2">Match Type</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Source</th>
                    <th className="px-3 py-2">Priority</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule) => (
                    <tr key={rule.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <span className="rounded-full border border-border px-2 py-1 text-xs">
                          {rule.pattern}
                        </span>
                      </td>
                      <td className="px-3 py-2">{getMatchTypeLabel(rule.match_type)}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full border border-border px-2 py-1 text-xs">
                          {rule.category_name || rule.category_id}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {rule.source_name ? (
                          <span className="rounded-full border border-border px-2 py-1 text-xs">
                            {rule.source_name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">All sources</span>
                        )}
                      </td>
                      <td className="px-3 py-2">{rule.priority}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-600"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>

      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">Create New Rule</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-sm font-medium">Pattern</label>
                <input
                  value={newRule.pattern}
                  onChange={(e) => setNewRule({ ...newRule, pattern: e.target.value })}
                  placeholder="e.g., TRADER JOE"
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  The text to match in transaction descriptions (case-insensitive)
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">Match Type</label>
                <select
                  value={newRule.match_type}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      match_type: e.target.value as "contains" | "starts_with" | "exact",
                    })
                  }
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="contains">Contains</option>
                  <option value="starts_with">Starts With</option>
                  <option value="exact">Exact Match</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Category</label>
                <select
                  value={newRule.category_id}
                  onChange={(e) => setNewRule({ ...newRule, category_id: e.target.value })}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="" disabled>
                    Select category
                  </option>
                {flatCategories.map((cat) => (
                  <option
                    key={cat.id}
                    value={cat.id}
                  >
                    {(cat.level || 0) > 0 ? "→ " : ""}
                    {cat.name}
                  </option>
                ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Source (Optional)</label>
                <select
                  value={newRule.source_id}
                  onChange={(e) => setNewRule({ ...newRule, source_id: e.target.value })}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="">All sources</option>
                {sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Priority</label>
                <input
                  type="number"
                  value={newRule.priority}
                  onChange={(e) => setNewRule({ ...newRule, priority: parseInt(e.target.value, 10) || 0 })}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Higher priority rules are checked first (default: 0)
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDialog(false)}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateRule}
                disabled={!newRule.pattern || !newRule.category_id}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                Create Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



