import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  CircularProgress,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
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
    } catch (err: any) {
      setError(err.message || "Failed to create rule");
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
    } catch (err: any) {
      setError(err.message || "Failed to apply rules");
    } finally {
      setApplying(false);
    }
  }

  async function handleDeleteRule(id: string) {
    if (confirm("Are you sure you want to delete this rule?")) {
      try {
        await deleteRule(id);
      } catch (err: any) {
        setError(err.message || "Failed to delete rule");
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
        Transaction Rules
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Automatically categorize transactions based on description patterns
      </Typography>

      <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setShowDialog(true)}
        >
          New Rule
        </Button>
        <Button
          variant="outlined"
          startIcon={applying ? <CircularProgress size={20} /> : <PlayArrowIcon />}
          onClick={handleApplyRules}
          disabled={applying || rules.length === 0}
        >
          {applying ? "Applying..." : "Apply Rules to Uncategorized"}
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {applyResult && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setApplyResult(null)}>
          {applyResult}
        </Alert>
      )}

      <Card>
        <CardContent>
          {rules.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No rules yet
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Create your first rule to automatically categorize transactions
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setShowDialog(true)}
              >
                Create Rule
              </Button>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Pattern</TableCell>
                    <TableCell>Match Type</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Source</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rules.map((rule) => (
                    <TableRow key={rule.id} hover>
                      <TableCell>
                        <Chip label={rule.pattern} variant="outlined" />
                      </TableCell>
                      <TableCell>{getMatchTypeLabel(rule.match_type)}</TableCell>
                      <TableCell>
                        <Chip label={rule.category_name || rule.category_id} size="small" />
                      </TableCell>
                      <TableCell>
                        {rule.source_name ? (
                          <Chip label={rule.source_name} size="small" variant="outlined" />
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            All sources
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{rule.priority}</TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteRule(rule.id)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Create Rule Dialog */}
      <Dialog open={showDialog} onClose={() => setShowDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Rule</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
            <TextField
              label="Pattern"
              value={newRule.pattern}
              onChange={(e) => setNewRule({ ...newRule, pattern: e.target.value })}
              placeholder="e.g., TRADER JOE"
              fullWidth
              helperText="The text to match in transaction descriptions (case-insensitive)"
            />

            <FormControl fullWidth>
              <InputLabel>Match Type</InputLabel>
              <Select
                value={newRule.match_type}
                onChange={(e) =>
                  setNewRule({
                    ...newRule,
                    match_type: e.target.value as "contains" | "starts_with" | "exact",
                  })
                }
                label="Match Type"
              >
                <MenuItem value="contains">Contains</MenuItem>
                <MenuItem value="starts_with">Starts With</MenuItem>
                <MenuItem value="exact">Exact Match</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={newRule.category_id}
                onChange={(e) => setNewRule({ ...newRule, category_id: e.target.value })}
                label="Category"
              >
                {flatCategories.map((cat) => (
                  <MenuItem
                    key={cat.id}
                    value={cat.id}
                    sx={{ pl: (cat.level || 0) * 4 + 2 }}
                  >
                    {cat.level && cat.level > 0 && "→ "}
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Source (Optional)</InputLabel>
              <Select
                value={newRule.source_id}
                onChange={(e) => setNewRule({ ...newRule, source_id: e.target.value })}
                label="Source (Optional)"
              >
                <MenuItem value="">
                  <em>All sources</em>
                </MenuItem>
                {sources.map((source) => (
                  <MenuItem key={source.id} value={source.id}>
                    {source.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Priority"
              type="number"
              value={newRule.priority}
              onChange={(e) =>
                setNewRule({ ...newRule, priority: parseInt(e.target.value) || 0 })
              }
              fullWidth
              helperText="Higher priority rules are checked first (default: 0)"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDialog(false)}>Cancel</Button>
          <Button
            onClick={handleCreateRule}
            variant="contained"
            disabled={!newRule.pattern || !newRule.category_id}
          >
            Create Rule
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}



