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

export const loadTransactions = (): Transaction[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load transactions:', error);
    return [];
  }
};

