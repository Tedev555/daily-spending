import { Transaction } from '../types';

const STORAGE_KEY = 'daily-spending-transactions';

export const saveTransactions = (transactions: Transaction[]): void => {
  try {
    console.log('Saving transactions:', transactions);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error('Failed to save transactions:', error);
  }
};

