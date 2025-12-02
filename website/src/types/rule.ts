export interface TransactionRule {
  id: string;
  pattern: string;
  match_type: "contains" | "starts_with" | "exact";
  category_id: string;
  source_id?: string | null;
  priority: number;
  created_at: string;
  // Joined fields
  category_name?: string;
  source_name?: string;
}

export interface RuleSuggestion {
  matched: boolean;
  rule?: {
    id: string;
    pattern: string;
    match_type: string;
  };
  category?: {
    id: string;
    name: string;
  };
}


