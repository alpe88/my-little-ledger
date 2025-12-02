export interface Source {
  id: string;
  name: string;
  type: "checking" | "savings" | "credit_card" | "other";
  parser_name?: string | null;
  starting_balance?: number;
  starting_balance_date?: string | null;
  account_type?: "asset" | "liability";
  include_in_net_worth?: boolean;
  created_at: string;
}

export interface SourceBalance extends Source {
  current_balance: number;
  transaction_total: number;
}

export interface NetWorth {
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
}
