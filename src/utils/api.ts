import { Transaction, TransactionSummary } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: response.statusText }));
    throw new ApiError(response.status, errorData.error || response.statusText);
  }

  return response.json();
}

export const api = {
  // Get all transactions
  async getTransactions(): Promise<Transaction[]> {
    const result = await fetchApi<Transaction[] | null>('/transactions');
    return result || [];
  },

  // Get a single transaction
  async getTransaction(id: string): Promise<Transaction> {
    return fetchApi<Transaction>(`/transactions/${id}`);
  },

  // Create a new transaction
  async createTransaction(data: {
    type: 'income' | 'spending';
    amount: number;
    description: string;
    date: string;
    category?: string;
    tags?: string[];
  }): Promise<Transaction> {
    return fetchApi<Transaction>('/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Update a transaction
  async updateTransaction(
    id: string,
    data: {
      type: 'income' | 'spending';
      amount: number;
      description: string;
      date: string;
      category?: string;
      tags?: string[];
    }
  ): Promise<Transaction> {
    return fetchApi<Transaction>(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Delete a transaction
  async deleteTransaction(id: string): Promise<void> {
    await fetchApi<void>(`/transactions/${id}`, {
      method: 'DELETE',
    });
  },

  // Get summary
  async getSummary(): Promise<TransactionSummary> {
    return fetchApi<TransactionSummary>('/summary');
  },
};

export { ApiError };

