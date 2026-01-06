import { Transaction, TransactionSummary } from '../types';

export const calculateSummary = (transactions: Transaction[]): TransactionSummary => {
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalSpending = transactions
    .filter(t => t.type === 'spending')
    .reduce((sum, t) => sum + t.amount, 0);
  
  return {
    totalIncome,
    totalSpending,
    balance: totalIncome - totalSpending,
  };
};

