import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { getErrorMessage } from "../lib/errors";
import { transactionService } from "../services/transactions";

export const Route = createFileRoute("/transfers")({
  component: TransfersPage,
});

interface TransferCandidate {
  id: string;
  date: string;
  description: string;
  amount: number;
  source: string;
  source_name: string;
  source_type: string;
  type: "debit" | "credit";
}

interface SuggestedMatch extends TransferCandidate {
  match_score: number;
  amount_difference: number;
  date_difference_days: number;
}

function TransfersPage() {
  const [candidates, setCandidates] = useState<TransferCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Record<string, SuggestedMatch[]>>({});
  const [loadingSuggestions, setLoadingSuggestions] = useState<Record<string, boolean>>({});

  // Link dialog state
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<TransferCandidate | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<SuggestedMatch | null>(null);
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    loadCandidates();
  }, []);

  async function loadCandidates() {
    try {
      setLoading(true);
      const data = await transactionService.getTransferCandidates();
      setCandidates(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load transfer candidates"));
    } finally {
      setLoading(false);
    }
  }

  async function loadSuggestionsForCandidate(candidateId: string) {
    if (suggestions[candidateId]) {
      return; // Already loaded
    }

    try {
      setLoadingSuggestions((prev) => ({ ...prev, [candidateId]: true }));
      const matches = await transactionService.getSuggestedMatches(candidateId);
      setSuggestions((prev) => ({ ...prev, [candidateId]: matches }));
    } catch (err) {
      console.error("Failed to load suggestions:", getErrorMessage(err, "Unknown error"));
    } finally {
      setLoadingSuggestions((prev) => ({ ...prev, [candidateId]: false }));
    }
  }

  function handleToggleRow(candidateId: string) {
    if (expandedRow === candidateId) {
      setExpandedRow(null);
    } else {
      setExpandedRow(candidateId);
      loadSuggestionsForCandidate(candidateId);
    }
  }

  function handleOpenLinkDialog(candidate: TransferCandidate, match: SuggestedMatch) {
    setSelectedCandidate(candidate);
    setSelectedMatch(match);
    setLinkDialogOpen(true);
  }

  async function handleConfirmLink() {
    if (!selectedCandidate || !selectedMatch) return;

    try {
      setLinking(true);
      await transactionService.linkTransfer(selectedCandidate.id, selectedMatch.id);
      setLinkDialogOpen(false);
      setSelectedCandidate(null);
      setSelectedMatch(null);
      // Reload candidates
      await loadCandidates();
      // Clear suggestions cache
      setSuggestions({});
      setExpandedRow(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to link transactions"));
    } finally {
      setLinking(false);
    }
  }

  function getConfidenceColor(score: number): "success" | "warning" | "error" {
    if (score >= 80) return "success";
    if (score >= 60) return "warning";
    return "error";
  }

  if (loading) {
    return (
      <div className="py-8 text-center text-muted-foreground">Loading transfer candidates...</div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div>
        <h2 className="text-3xl font-bold">Link Transfers</h2>
        <p className="mt-1 text-muted-foreground">
          Link credit card payments between accounts to avoid double-counting
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {candidates.length === 0 ? (
        <section className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="mb-2 text-5xl">✅</p>
          <p className="text-lg font-semibold">All transfers are linked!</p>
          <p className="text-sm text-muted-foreground">
                No unlinked credit card payment transactions found
          </p>
        </section>
      ) : (
        <section className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-semibold">
              Unlinked Transfer Transactions ({candidates.length})
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Click on a transaction to see suggested matching transactions
            </p>

            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="w-14 px-3 py-2"></th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2">Account</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((candidate) => (
                    <tr key={candidate.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          className="rounded border border-border px-2 py-1 text-xs"
                        onClick={() => handleToggleRow(candidate.id)}
                      >
                          {expandedRow === candidate.id ? "▾" : "▸"}
                        </button>
                      </td>
                      <td className="px-3 py-2">{candidate.date}</td>
                      <td className="px-3 py-2">{candidate.description}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full border border-border px-2 py-1 text-xs">
                          {candidate.source_name}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full border px-2 py-1 text-xs ${
                            candidate.type === "debit"
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {candidate.type === "debit" ? "Payment" : "Charge"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-bold">
                        <span className={candidate.type === "debit" ? "text-emerald-600" : "text-red-600"}>
                            {candidate.type === "debit" ? "+" : "-"}$
                            {Math.abs(candidate.amount).toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {expandedRow && (
              <div className="mt-3 rounded-md bg-muted/50 p-3">
                {loadingSuggestions[expandedRow] ? (
                  <p className="text-sm text-muted-foreground">Loading suggestions...</p>
                ) : suggestions[expandedRow]?.length ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Suggested Matches</p>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="px-2 py-1">Confidence</th>
                            <th className="px-2 py-1">Date</th>
                            <th className="px-2 py-1">Description</th>
                            <th className="px-2 py-1">Account</th>
                            <th className="px-2 py-1 text-right">Amount</th>
                            <th className="px-2 py-1">Difference</th>
                            <th className="px-2 py-1 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {suggestions[expandedRow].map((match) => (
                            <tr key={match.id} className="border-t border-border">
                              <td className="px-2 py-1">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-16 rounded-full bg-muted">
                                    <div
                                      className={`h-2 rounded-full ${
                                        getConfidenceColor(match.match_score) === "success"
                                          ? "bg-emerald-500"
                                          : getConfidenceColor(match.match_score) === "warning"
                                            ? "bg-amber-500"
                                            : "bg-red-500"
                                      }`}
                                      style={{ width: `${match.match_score}%` }}
                                    />
                                  </div>
                                  <span className="text-xs">{match.match_score}%</span>
                                </div>
                              </td>
                              <td className="px-2 py-1">{match.date}</td>
                              <td className="px-2 py-1">{match.description}</td>
                              <td className="px-2 py-1">
                                <span className="rounded-full border border-border px-2 py-1 text-xs">
                                  {match.source_name}
                                </span>
                              </td>
                              <td className="px-2 py-1 text-right">
                                {match.type === "debit" ? "+" : "-"}${Math.abs(match.amount).toFixed(2)}
                              </td>
                              <td className="px-2 py-1 text-xs text-muted-foreground">
                                ${match.amount_difference.toFixed(2)} • {match.date_difference_days}d
                              </td>
                              <td className="px-2 py-1 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const candidate = candidates.find((item) => item.id === expandedRow);
                                    if (candidate) handleOpenLinkDialog(candidate, match);
                                  }}
                                  className="rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground"
                                >
                                  Link
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No matching transactions found</p>
                )}
              </div>
            )}
        </section>
      )}

      {linkDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 shadow-lg">
            <h3 className="text-lg font-semibold">Confirm Transfer Link</h3>
          {selectedCandidate && selectedMatch && (
            <div className="space-y-3 py-3">
              <p className="text-sm font-semibold">Link these two transactions?</p>

              <div className="rounded-md border border-border bg-primary/5 p-3">
                <p className="text-xs text-muted-foreground">Transaction 1</p>
                <p className="text-sm font-bold">
                    {selectedCandidate.description}
                </p>
                <div className="mt-1 flex gap-2 text-xs">
                  <span className="rounded-full border border-border px-2 py-1">
                    {selectedCandidate.source_name}
                  </span>
                  <span className="rounded-full border border-border px-2 py-1">
                    {selectedCandidate.date}
                  </span>
                  <span className="px-1 font-bold">${Math.abs(selectedCandidate.amount).toFixed(2)}</span>
                </div>
              </div>

              <div className="rounded-md border border-border bg-muted p-3">
                <p className="text-xs text-muted-foreground">Transaction 2</p>
                <p className="text-sm font-bold">
                    {selectedMatch.description}
                </p>
                <div className="mt-1 flex gap-2 text-xs">
                  <span className="rounded-full border border-border px-2 py-1">
                    {selectedMatch.source_name}
                  </span>
                  <span className="rounded-full border border-border px-2 py-1">
                    {selectedMatch.date}
                  </span>
                  <span className="px-1 font-bold">${Math.abs(selectedMatch.amount).toFixed(2)}</span>
                </div>
                <div className="mt-2">
                  <span
                    className={`rounded-full border px-2 py-1 text-xs ${
                      getConfidenceColor(selectedMatch.match_score) === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : getConfidenceColor(selectedMatch.match_score) === "warning"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {selectedMatch.match_score}% Confidence
                  </span>
                </div>
              </div>

              <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                Both transactions will be excluded from balance calculations to avoid double-counting.
              </div>
            </div>
          )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkDialogOpen(false)}
                disabled={linking}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLink}
                disabled={linking}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {linking ? "Linking..." : "Confirm Link"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



