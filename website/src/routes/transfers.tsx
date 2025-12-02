import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  Box,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  IconButton,
  Collapse,
} from "@mui/material";
import LinkIcon from "@mui/icons-material/Link";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { transactionService } from "../services/transactions";
import { useSources } from "../hooks/use-sources";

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
  const { sources } = useSources();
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
    } catch (err: any) {
      setError(err.message || "Failed to load transfer candidates");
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
    } catch (err: any) {
      console.error("Failed to load suggestions:", err);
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
    } catch (err: any) {
      setError(err.message || "Failed to link transactions");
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
      <Container maxWidth="lg">
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Link Transfers
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Link credit card payments between accounts to avoid double-counting
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {candidates.length === 0 ? (
        <Card>
          <CardContent>
            <Box sx={{ textAlign: "center", py: 8 }}>
              <CheckCircleIcon sx={{ fontSize: 64, color: "success.main", mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                All transfers are linked!
              </Typography>
              <Typography variant="body2" color="text.secondary">
                No unlinked credit card payment transactions found
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Unlinked Transfer Transactions ({candidates.length})
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Click on a transaction to see suggested matching transactions
            </Typography>

            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell width={50}></TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Account</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell align="right">Amount</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {candidates.map((candidate) => (
                    <>
                      <TableRow
                        key={candidate.id}
                        hover
                        onClick={() => handleToggleRow(candidate.id)}
                        sx={{ cursor: "pointer" }}
                      >
                        <TableCell>
                          <IconButton size="small">
                            {expandedRow === candidate.id ? (
                              <ExpandLessIcon />
                            ) : (
                              <ExpandMoreIcon />
                            )}
                          </IconButton>
                        </TableCell>
                        <TableCell>{candidate.date}</TableCell>
                        <TableCell>{candidate.description}</TableCell>
                        <TableCell>
                          <Chip
                            label={candidate.source_name}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={candidate.type === "debit" ? "Payment" : "Charge"}
                            color={candidate.type === "debit" ? "info" : "error"}
                            size="small"
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            fontWeight="bold"
                            color={
                              candidate.type === "debit" ? "success.main" : "error.main"
                            }
                          >
                            {candidate.type === "debit" ? "+" : "-"}$
                            {Math.abs(candidate.amount).toFixed(2)}
                          </Typography>
                        </TableCell>
                      </TableRow>

                      {/* Expanded row with suggestions */}
                      <TableRow>
                        <TableCell colSpan={6} sx={{ py: 0, borderBottom: 0 }}>
                          <Collapse in={expandedRow === candidate.id} timeout="auto">
                            <Box sx={{ py: 2, px: 4, bgcolor: "action.hover" }}>
                              {loadingSuggestions[candidate.id] ? (
                                <CircularProgress size={24} />
                              ) : suggestions[candidate.id]?.length > 0 ? (
                                <>
                                  <Typography variant="subtitle2" gutterBottom>
                                    Suggested Matches
                                  </Typography>
                                  <Table size="small">
                                    <TableHead>
                                      <TableRow>
                                        <TableCell>Confidence</TableCell>
                                        <TableCell>Date</TableCell>
                                        <TableCell>Description</TableCell>
                                        <TableCell>Account</TableCell>
                                        <TableCell align="right">Amount</TableCell>
                                        <TableCell>Difference</TableCell>
                                        <TableCell align="right">Action</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {suggestions[candidate.id].map((match) => (
                                        <TableRow key={match.id} hover>
                                          <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                              <LinearProgress
                                                variant="determinate"
                                                value={match.match_score}
                                                color={getConfidenceColor(match.match_score)}
                                                sx={{ width: 60, height: 6, borderRadius: 1 }}
                                              />
                                              <Typography variant="caption">
                                                {match.match_score}%
                                              </Typography>
                                            </Box>
                                          </TableCell>
                                          <TableCell>{match.date}</TableCell>
                                          <TableCell>{match.description}</TableCell>
                                          <TableCell>
                                            <Chip
                                              label={match.source_name}
                                              size="small"
                                              variant="outlined"
                                            />
                                          </TableCell>
                                          <TableCell align="right">
                                            {match.type === "debit" ? "+" : "-"}$
                                            {Math.abs(match.amount).toFixed(2)}
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="caption" color="text.secondary">
                                              ${match.amount_difference.toFixed(2)} •{" "}
                                              {match.date_difference_days}d
                                            </Typography>
                                          </TableCell>
                                          <TableCell align="right">
                                            <Button
                                              size="small"
                                              variant="contained"
                                              startIcon={<LinkIcon />}
                                              onClick={() => handleOpenLinkDialog(candidate, match)}
                                            >
                                              Link
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </>
                              ) : (
                                <Typography variant="body2" color="text.secondary">
                                  No matching transactions found
                                </Typography>
                              )}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      {/* Link Confirmation Dialog */}
      <Dialog open={linkDialogOpen} onClose={() => !linking && setLinkDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Transfer Link</DialogTitle>
        <DialogContent>
          {selectedCandidate && selectedMatch && (
            <Box sx={{ py: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Link these two transactions?
              </Typography>

              <Card variant="outlined" sx={{ mb: 2, bgcolor: "primary.50" }}>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">
                    Transaction 1
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {selectedCandidate.description}
                  </Typography>
                  <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
                    <Chip label={selectedCandidate.source_name} size="small" />
                    <Chip label={selectedCandidate.date} size="small" variant="outlined" />
                    <Typography fontWeight="bold">
                      ${Math.abs(selectedCandidate.amount).toFixed(2)}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              <Card variant="outlined" sx={{ bgcolor: "secondary.50" }}>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">
                    Transaction 2
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {selectedMatch.description}
                  </Typography>
                  <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
                    <Chip label={selectedMatch.source_name} size="small" />
                    <Chip label={selectedMatch.date} size="small" variant="outlined" />
                    <Typography fontWeight="bold">
                      ${Math.abs(selectedMatch.amount).toFixed(2)}
                    </Typography>
                  </Box>
                  <Box sx={{ mt: 2 }}>
                    <Chip
                      label={`${selectedMatch.match_score}% Confidence`}
                      color={getConfidenceColor(selectedMatch.match_score)}
                      size="small"
                    />
                  </Box>
                </CardContent>
              </Card>

              <Alert severity="info" sx={{ mt: 2 }}>
                Both transactions will be excluded from balance calculations to avoid double-counting.
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLinkDialogOpen(false)} disabled={linking}>
            Cancel
          </Button>
          <Button onClick={handleConfirmLink} variant="contained" disabled={linking}>
            {linking ? <CircularProgress size={24} /> : "Confirm Link"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}



