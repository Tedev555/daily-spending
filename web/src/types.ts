export type TransactionType = 'income' | 'spending';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  category?: string;
  tags?: string[];
  account_id?: string;
  currency?: string;
}

export interface TransactionSummary {
  totalIncome: number;
  totalSpending: number;
  balance: number;
  total_account_balance?: number;
  currency?: string;
}

export type AccountType = 'checking' | 'savings' | 'investment' | 'credit' | 'loan' | 'cash';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

export type InvestmentTransactionType = 'buy' | 'sell' | 'dividend' | 'interest' | 'fee' | 'transfer_in' | 'transfer_out';

export interface InvestmentHolding {
  id: string;
  account_id: string;
  symbol?: string;
  name?: string;
  quantity: number;
  average_cost_basis: number;
  current_price?: number;
  last_updated?: string;
  created_at: string;
  updated_at: string;
}

export interface InvestmentTransaction {
  id: string;
  account_id: string;
  transaction_id?: string;
  type: InvestmentTransactionType;
  symbol?: string;
  quantity?: number;
  price_per_share?: number;
  total_amount: number;
  fees: number;
  realized_gain_loss?: number;
  date: string;
  notes?: string;
  created_at: string;
}

export interface InvestmentSummary {
  totalInvested: number;
  currentValue: number;
  totalReturn: number;
  totalReturnPercent: number;
  dividendsReceived: number;
  capitalGains: number;
  capitalLosses: number;
  feesPaid: number;
}

export interface UserSettings {
  id: string;
  main_currency: string;
  created_at: string;
  updated_at: string;
}

export interface ExchangeRate {
  id: string;
  base_currency: string;
  target_currency: string;
  rate: number;
  date: string;
  source: string;
  created_at: string;
  updated_at: string;
}
