export type TransactionType = 'income' | 'spending';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  category?: string;
  tags?: string[];
}

export interface TransactionSummary {
  totalIncome: number;
  totalSpending: number;
  balance: number;
}

