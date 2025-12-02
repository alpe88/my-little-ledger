export interface TransactionSplit {
  id: string;
  transaction_id: string;
  category_id: string;
  amount: number;
  notes?: string | null;
  created_at: string;

  // Joined fields from API
  category_name?: string;
  category_color?: string;
}

export interface CreateSplitRequest {
  category_id: string;
  amount: number;
  notes?: string;
}

export interface CreateSplitsRequest {
  splits: CreateSplitRequest[];
}

