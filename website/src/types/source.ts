export interface Source {
  id: string;
  name: string;
  type: "checking" | "savings" | "credit_card" | "other";
  parser_name?: string | null;
  created_at: string;
}
