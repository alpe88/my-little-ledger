export interface CreditHealth {
  source: string;
  source_name: string;
  source_type: string;
  total_charges: number;
  total_payments: number;
  total_interest: number;
  charge_count: number;
  payment_count: number;
  net_change: number;
  paid_in_full: boolean;
  payment_rate: string;
}

export interface CreditHealthSummary {
  total_charges: number;
  total_payments: number;
  total_interest: number;
  active_sources: number;
  net_debt: number;
  payment_rate: string;
  carrying_balance: boolean;
}


